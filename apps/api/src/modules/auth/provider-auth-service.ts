import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import {
  AuthErrorCode,
  type AuthProviders,
  newId,
  type TelegramLoginInput,
} from "@flashcard/shared";
import {
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { OAuth2Client, type TokenPayload } from "google-auth-library";
import { ENV } from "../../config/config-module.js";
import type { Env } from "../../config/env.js";
import { type Database, DB } from "../../database/database-module.js";
import { authIdentities, users } from "../../database/schema/index.js";
import { AuthService, type SignedIn } from "./auth-service.js";

/** Telegram login data older than this is refused, so a captured callback cannot be replayed later. */
const TELEGRAM_MAX_AGE_SECONDS = 24 * 60 * 60;

interface ExternalProfile {
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
}

@Injectable()
export class ProviderAuthService {
  private readonly logger = new Logger(ProviderAuthService.name);
  private readonly google: OAuth2Client | null;
  private telegramBotUsername: Promise<string | null> | null = null;

  constructor(
    @Inject(DB) private readonly db: Database,
    @Inject(ENV) private readonly env: Env,
    private readonly auth: AuthService,
  ) {
    this.google = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;
  }

  async providers(): Promise<AuthProviders> {
    return {
      googleClientId: this.env.GOOGLE_CLIENT_ID ?? null,
      telegramBotUsername: await this.botUsername(),
    };
  }

  /** Verifies a Google ID token from Google Identity Services and signs the user in. */
  async signInWithGoogle(credential: string, userAgent: string | null): Promise<SignedIn> {
    if (!this.google || !this.env.GOOGLE_CLIENT_ID) throw notConfigured();
    let payload: TokenPayload | undefined;
    try {
      const ticket = await this.google.verifyIdToken({
        idToken: credential,
        audience: this.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException({ code: AuthErrorCode.InvalidCredentials });
    }
    if (!payload?.sub) throw new UnauthorizedException({ code: AuthErrorCode.InvalidCredentials });
    return this.signInWithIdentity(
      "google",
      payload.sub,
      {
        email: payload.email?.toLowerCase() ?? null,
        emailVerified: payload.email_verified === true,
        displayName: payload.name ?? null,
      },
      userAgent,
    );
  }

  /**
   * Checks the Telegram Login Widget signature (HMAC-SHA256 keyed with SHA-256 of the bot token,
   * as Telegram documents) and signs the user in.
   */
  async signInWithTelegram(input: TelegramLoginInput, userAgent: string | null): Promise<SignedIn> {
    const token = this.env.TELEGRAM_BOT_TOKEN;
    if (!token) throw notConfigured();
    const { hash, ...data } = input;
    const checkString = Object.entries(data)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => `${key}=${value}`)
      .sort()
      .join("\n");
    const secret = createHash("sha256").update(token).digest();
    const expected = createHmac("sha256", secret).update(checkString).digest();
    const given = Buffer.from(hash, "hex");
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      throw new UnauthorizedException({ code: AuthErrorCode.InvalidCredentials });
    }
    if (Date.now() / 1000 - input.auth_date > TELEGRAM_MAX_AGE_SECONDS) {
      throw new UnauthorizedException({ code: AuthErrorCode.InvalidCredentials });
    }
    const name =
      [input.first_name, input.last_name].filter(Boolean).join(" ") || input.username || null;
    return this.signInWithIdentity(
      "telegram",
      String(input.id),
      { email: null, emailVerified: false, displayName: name },
      userAgent,
    );
  }

  /**
   * Finds the user behind an external account, or creates one. A verified email that already
   * belongs to a user links the new provider to that user instead of creating a duplicate.
   */
  private async signInWithIdentity(
    provider: "google" | "telegram",
    providerUserId: string,
    profile: ExternalProfile,
    userAgent: string | null,
  ): Promise<SignedIn> {
    const [identity] = await this.db
      .select({ userId: authIdentities.userId })
      .from(authIdentities)
      .where(
        and(
          eq(authIdentities.provider, provider),
          eq(authIdentities.providerUserId, providerUserId),
        ),
      )
      .limit(1);
    let user = identity ? await this.auth.findById(identity.userId) : undefined;

    if (!user) {
      const sameEmail =
        profile.email && profile.emailVerified
          ? await this.auth.findByEmail(profile.email)
          : undefined;
      user = await this.db.transaction(async (tx) => {
        const owner =
          sameEmail ??
          (
            await tx
              .insert(users)
              .values({
                id: newId(),
                email: profile.emailVerified ? profile.email : null,
                emailVerifiedAt: profile.emailVerified ? new Date() : null,
                displayName: profile.displayName,
              })
              .returning()
          )[0];
        if (!owner) throw new Error("User was not created");
        await tx
          .insert(authIdentities)
          .values({ id: newId(), userId: owner.id, provider, providerUserId });
        return owner;
      });
    }
    return this.auth.startSession(user, userAgent);
  }

  /** The bot's username, which the widget needs. Asked from Telegram once and cached. */
  private botUsername(): Promise<string | null> {
    const token = this.env.TELEGRAM_BOT_TOKEN;
    if (!token) return Promise.resolve(null);
    this.telegramBotUsername ??= fetch(`https://api.telegram.org/bot${token}/getMe`)
      .then(
        (response) => response.json() as Promise<{ ok: boolean; result?: { username?: string } }>,
      )
      .then((body) => (body.ok ? (body.result?.username ?? null) : null))
      .catch((error: unknown) => {
        this.logger.warn(`Could not read the Telegram bot name: ${String(error)}`);
        // Try again on the next request rather than caching the failure.
        this.telegramBotUsername = null;
        return null;
      });
    return this.telegramBotUsername;
  }
}

function notConfigured() {
  return new ServiceUnavailableException({ code: AuthErrorCode.ProviderNotConfigured });
}
