import {
  AuthErrorCode,
  type AuthProvider,
  type AuthUser,
  type Locale,
  newId,
  type SessionInfo,
} from "@flashcard/shared";
import { ConflictException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { and, desc, eq, gt, isNull, ne } from "drizzle-orm";
import { ENV } from "../../config/config-module.js";
import type { Env } from "../../config/env.js";
import { type Database, DB } from "../../database/database-module.js";
import { authIdentities, emailTokens, sessions, users } from "../../database/schema/index.js";
import { MailService } from "../mail/mail-service.js";
import { MAIL_TEMPLATES } from "../mail/mail-templates.js";
import { hashPassword, randomToken, sameHash, sha256, verifyPassword } from "./crypto.js";
import { TokenService } from "./token-service.js";

/** A refresh token lives this long without use; every refresh extends it. */
export const SESSION_TTL_MS = 60 * 24 * 60 * 60 * 1000;
const VERIFY_EMAIL_TTL_MS = 48 * 60 * 60 * 1000;
const RESET_PASSWORD_TTL_MS = 60 * 60 * 1000;

type UserRow = typeof users.$inferSelect;

export interface SignedIn {
  accessToken: string;
  /** Goes into the httpOnly cookie, never into the response body. */
  refreshToken: string;
  user: AuthUser;
}

@Injectable()
export class AuthService {
  /** A real hash to check against for unknown emails, so login timing does not reveal them. */
  private readonly dummyHash = hashPassword(randomToken());

  constructor(
    @Inject(DB) private readonly db: Database,
    @Inject(ENV) private readonly env: Env,
    private readonly tokens: TokenService,
    private readonly mail: MailService,
  ) {}

  async register(
    input: { email: string; password: string; displayName?: string | undefined },
    context: { userAgent: string | null; locale: Locale },
  ): Promise<SignedIn> {
    const existing = await this.findByEmail(input.email);
    if (existing) throw new ConflictException({ code: AuthErrorCode.EmailTaken });
    const [user] = await this.db
      .insert(users)
      .values({
        id: newId(),
        email: input.email,
        passwordHash: await hashPassword(input.password),
        displayName: input.displayName ?? null,
      })
      .returning();
    if (!user) throw new Error("User was not created");
    await this.sendVerification(user, context.locale);
    return this.startSession(user, context.userAgent);
  }

  async login(
    input: { email: string; password: string },
    context: { userAgent: string | null },
  ): Promise<SignedIn> {
    const user = await this.findByEmail(input.email);
    // Check a password either way, so the response time does not reveal whether the email exists.
    const valid = await verifyPassword(
      user?.passwordHash ?? (await this.dummyHash),
      input.password,
    );
    if (!user?.passwordHash || !valid) {
      throw new UnauthorizedException({ code: AuthErrorCode.InvalidCredentials });
    }
    return this.startSession(user, context.userAgent);
  }

  /**
   * Swaps a refresh token for a new pair. The token is `<sessionId>.<secret>`; presenting a
   * secret that was already replaced means it was copied, so the session is revoked.
   */
  async refresh(refreshToken: string): Promise<SignedIn> {
    const [sessionId, secret] = refreshToken.split(".");
    if (!sessionId || !secret || !/^[0-9a-f-]{36}$/.test(sessionId)) throw this.unauthorized();
    const [session] = await this.db
      .select()
      .from(sessions)
      .where(
        and(
          eq(sessions.id, sessionId),
          isNull(sessions.revokedAt),
          gt(sessions.expiresAt, new Date()),
        ),
      )
      .limit(1);
    if (!session) throw this.unauthorized();
    if (!sameHash(session.refreshTokenHash, sha256(secret))) {
      await this.db
        .update(sessions)
        .set({ revokedAt: new Date() })
        .where(eq(sessions.id, session.id));
      throw this.unauthorized();
    }
    const user = await this.findById(session.userId);
    if (!user) throw this.unauthorized();

    const nextSecret = randomToken();
    await this.db
      .update(sessions)
      .set({
        refreshTokenHash: sha256(nextSecret),
        lastUsedAt: new Date(),
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      })
      .where(eq(sessions.id, session.id));
    return {
      accessToken: await this.tokens.sign({ userId: user.id, sessionId: session.id }),
      refreshToken: `${session.id}.${nextSecret}`,
      user: await this.toAuthUser(user),
    };
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    const sessionId = refreshToken?.split(".")[0];
    if (!sessionId || !/^[0-9a-f-]{36}$/.test(sessionId)) return;
    await this.db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, sessionId));
  }

  /** The user's live sessions, most recently used first. */
  async listSessions(userId: string, currentId: string): Promise<SessionInfo[]> {
    const rows = await this.db
      .select()
      .from(sessions)
      .where(this.liveSessionsOf(userId))
      .orderBy(desc(sessions.lastUsedAt));
    return rows.map((row) => ({
      id: row.id,
      userAgent: row.userAgent,
      createdAt: row.createdAt.toISOString(),
      lastUsedAt: row.lastUsedAt.toISOString(),
      current: row.id === currentId,
    }));
  }

  /**
   * Signs out one of the user's sessions. Its access token keeps working until it expires
   * (at most 15 minutes); the refresh token stops working right away.
   */
  async revokeSession(userId: string, sessionId: string): Promise<void> {
    await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(eq(sessions.id, sessionId), this.liveSessionsOf(userId)));
  }

  /** Signs out every session except the one making the request. */
  async revokeOtherSessions(userId: string, currentId: string): Promise<void> {
    await this.db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(and(ne(sessions.id, currentId), this.liveSessionsOf(userId)));
  }

  private liveSessionsOf(userId: string) {
    return and(
      eq(sessions.userId, userId),
      isNull(sessions.revokedAt),
      gt(sessions.expiresAt, new Date()),
    );
  }

  async me(userId: string): Promise<AuthUser> {
    const user = await this.findById(userId);
    if (!user) throw this.unauthorized();
    return this.toAuthUser(user);
  }

  async resendVerification(userId: string, locale: Locale): Promise<void> {
    const user = await this.findById(userId);
    if (user?.email && !user.emailVerifiedAt) await this.sendVerification(user, locale);
  }

  async verifyEmail(token: string): Promise<void> {
    const row = await this.useEmailToken(token, "verify_email");
    await this.db
      .update(users)
      .set({ emailVerifiedAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, row.userId));
  }

  /** Always succeeds, so the response does not reveal which emails have accounts. */
  async forgotPassword(email: string, locale: Locale): Promise<void> {
    const user = await this.findByEmail(email);
    if (!user?.email) return;
    const token = await this.createEmailToken(user.id, "reset_password", RESET_PASSWORD_TTL_MS);
    const template = MAIL_TEMPLATES.resetPassword[locale];
    await this.mail.send(
      user.email,
      template.subject,
      template.text(this.appLink("/reset-password", token)),
    );
  }

  /** Sets the new password and signs out every device, in case the old one was compromised. */
  async resetPassword(token: string, password: string): Promise<void> {
    const row = await this.useEmailToken(token, "reset_password");
    const now = new Date();
    await this.db.transaction(async (tx) => {
      await tx
        .update(users)
        // Following an emailed link also proves the address.
        .set({ passwordHash: await hashPassword(password), emailVerifiedAt: now, updatedAt: now })
        .where(eq(users.id, row.userId));
      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(and(eq(sessions.userId, row.userId), isNull(sessions.revokedAt)));
    });
  }

  /** Creates a session for a user who has just proven who they are. */
  async startSession(user: UserRow, userAgent: string | null): Promise<SignedIn> {
    const secret = randomToken();
    const sessionId = newId();
    await this.db.insert(sessions).values({
      id: sessionId,
      userId: user.id,
      refreshTokenHash: sha256(secret),
      userAgent,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    });
    return {
      accessToken: await this.tokens.sign({ userId: user.id, sessionId }),
      refreshToken: `${sessionId}.${secret}`,
      user: await this.toAuthUser(user),
    };
  }

  async findByEmail(email: string): Promise<UserRow | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    return user;
  }

  async findById(id: string): Promise<UserRow | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return user;
  }

  async toAuthUser(user: UserRow): Promise<AuthUser> {
    const identities = await this.db
      .select({ provider: authIdentities.provider })
      .from(authIdentities)
      .where(eq(authIdentities.userId, user.id));
    const providers: AuthProvider[] = [
      ...(user.passwordHash ? (["password"] as const) : []),
      ...identities.map((identity) => identity.provider),
    ];
    return {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerifiedAt !== null,
      displayName: user.displayName,
      providers,
    };
  }

  private async sendVerification(user: UserRow, locale: Locale): Promise<void> {
    if (!user.email) return;
    const token = await this.createEmailToken(user.id, "verify_email", VERIFY_EMAIL_TTL_MS);
    const template = MAIL_TEMPLATES.verifyEmail[locale];
    await this.mail.send(
      user.email,
      template.subject,
      template.text(this.appLink("/verify-email", token)),
    );
  }

  private async createEmailToken(
    userId: string,
    type: "verify_email" | "reset_password",
    ttlMs: number,
  ): Promise<string> {
    const token = randomToken();
    await this.db.insert(emailTokens).values({
      id: newId(),
      userId,
      type,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + ttlMs),
    });
    return token;
  }

  /** Marks a link token as used, or rejects it if unknown, expired or already used. */
  private async useEmailToken(token: string, type: "verify_email" | "reset_password") {
    const [row] = await this.db
      .update(emailTokens)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(emailTokens.tokenHash, sha256(token)),
          eq(emailTokens.type, type),
          isNull(emailTokens.usedAt),
          gt(emailTokens.expiresAt, new Date()),
        ),
      )
      .returning();
    if (!row) throw new UnauthorizedException({ code: AuthErrorCode.InvalidToken });
    return row;
  }

  private appLink(path: string, token: string): string {
    const url = new URL(path, this.env.APP_URL);
    url.searchParams.set("token", token);
    return url.toString();
  }

  private unauthorized() {
    return new UnauthorizedException({ code: AuthErrorCode.Unauthorized });
  }
}
