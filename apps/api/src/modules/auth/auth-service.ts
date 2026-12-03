import {
  AuthErrorCode,
  type AuthProvider,
  type AuthUser,
  newId,
  type SessionInfo,
} from "@flashcard/shared";
import { ConflictException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { and, desc, eq, gt, isNull, ne } from "drizzle-orm";
import { type Database, DB } from "../../database/database-module.js";
import { authIdentities, sessions, users } from "../../database/schema/index.js";
import {
  hashPassword,
  newRecoveryCode,
  randomToken,
  recoveryCodeHash,
  sameHash,
  sha256,
  verifyPassword,
} from "./crypto.js";
import { TokenService } from "./token-service.js";

/** A refresh token lives this long without use; every refresh extends it. */
export const SESSION_TTL_MS = 60 * 24 * 60 * 60 * 1000;
/** Postgres error code for a broken unique constraint. */
const UNIQUE_VIOLATION = "23505";

type UserRow = typeof users.$inferSelect;

export interface SignedIn {
  accessToken: string;
  /** Goes into the httpOnly cookie, never into the response body. */
  refreshToken: string;
  user: AuthUser;
}

export interface SignedInWithCode extends SignedIn {
  recoveryCode: string;
}

@Injectable()
export class AuthService {
  /** A real hash to check against for unknown usernames, so login timing does not reveal them. */
  private readonly dummyHash = hashPassword(randomToken());

  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly tokens: TokenService,
  ) {}

  /** Creates an account. The recovery code in the result is shown to the user once. */
  async register(
    input: { username: string; password: string; displayName?: string | undefined },
    context: { userAgent: string | null },
  ): Promise<SignedInWithCode> {
    if (await this.findByUsername(input.username)) throw this.usernameTaken();
    const recoveryCode = newRecoveryCode();
    let user: UserRow | undefined;
    try {
      [user] = await this.db
        .insert(users)
        .values({
          id: newId(),
          username: input.username,
          passwordHash: await hashPassword(input.password),
          recoveryCodeHash: recoveryCodeHash(recoveryCode),
          displayName: input.displayName ?? null,
        })
        .returning();
    } catch (error) {
      // Two sign-ups with the same name at once: the second one loses here.
      if (isUniqueViolation(error)) throw this.usernameTaken();
      throw error;
    }
    if (!user) throw new Error("User was not created");
    return { ...(await this.startSession(user, context.userAgent)), recoveryCode };
  }

  async login(
    input: { username: string; password: string },
    context: { userAgent: string | null },
  ): Promise<SignedIn> {
    const user = await this.findByUsername(input.username);
    // Check a password either way, so the response time does not reveal whether the name exists.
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
   * Sets a new password with the recovery code. The code is used up and replaced by a new one, and
   * every other device is signed out, in case the old password was known to someone else.
   */
  async recover(
    input: { username: string; recoveryCode: string; password: string },
    context: { userAgent: string | null },
  ): Promise<SignedInWithCode> {
    const user = await this.findByUsername(input.username);
    const matches =
      user?.recoveryCodeHash != null &&
      sameHash(user.recoveryCodeHash, recoveryCodeHash(input.recoveryCode));
    if (!user || !matches) {
      throw new UnauthorizedException({ code: AuthErrorCode.InvalidRecoveryCode });
    }
    const recoveryCode = newRecoveryCode();
    const now = new Date();
    const [updated] = await this.db.transaction(async (tx) => {
      await tx
        .update(sessions)
        .set({ revokedAt: now })
        .where(and(eq(sessions.userId, user.id), isNull(sessions.revokedAt)));
      return tx
        .update(users)
        .set({
          passwordHash: await hashPassword(input.password),
          recoveryCodeHash: recoveryCodeHash(recoveryCode),
          updatedAt: now,
        })
        .where(eq(users.id, user.id))
        .returning();
    });
    if (!updated) throw this.unauthorized();
    return { ...(await this.startSession(updated, context.userAgent)), recoveryCode };
  }

  /** Replaces the recovery code, for a user who lost it. Needs the current password. */
  async newRecoveryCode(userId: string, password: string): Promise<string> {
    const user = await this.findById(userId);
    if (!user?.passwordHash || !(await verifyPassword(user.passwordHash, password))) {
      throw new UnauthorizedException({ code: AuthErrorCode.InvalidCredentials });
    }
    const recoveryCode = newRecoveryCode();
    await this.db
      .update(users)
      .set({ recoveryCodeHash: recoveryCodeHash(recoveryCode), updatedAt: new Date() })
      .where(eq(users.id, user.id));
    return recoveryCode;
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

  async findByUsername(username: string): Promise<UserRow | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.username, username)).limit(1);
    return user;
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
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      providers,
    };
  }

  private unauthorized() {
    return new UnauthorizedException({ code: AuthErrorCode.Unauthorized });
  }

  private usernameTaken() {
    return new ConflictException({ code: AuthErrorCode.UsernameTaken });
  }
}

/** Drizzle wraps driver errors, so the Postgres code may sit on the error or on its cause. */
function isUniqueViolation(error: unknown): boolean {
  const codeOf = (value: unknown) => (value as { code?: unknown } | null)?.code;
  return (
    codeOf(error) === UNIQUE_VIOLATION ||
    codeOf((error as { cause?: unknown } | null)?.cause) === UNIQUE_VIOLATION
  );
}
