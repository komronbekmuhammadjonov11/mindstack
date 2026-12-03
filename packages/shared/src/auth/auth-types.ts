// Plain types and constants only: the web app imports these, and zod must stay out of its bundle.

export type AuthProvider = "password" | "google" | "telegram";

export interface AuthUser {
  id: string;
  /** Null for accounts created through Google or Telegram. */
  username: string | null;
  /** Only for accounts created through Google. */
  email: string | null;
  displayName: string | null;
  providers: AuthProvider[];
}

/** Returned by every sign-in endpoint. The refresh token travels separately, as an httpOnly cookie. */
export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

/** Sign-up and recovery also return a new recovery code. It is shown once and never stored. */
export interface RecoveryResponse extends AuthResponse {
  recoveryCode: string;
}

export interface RecoveryCodeResponse {
  recoveryCode: string;
}

/** Recovery codes use Crockford's base32: no I, L, O or U, so they are easy to read and type. */
export const RECOVERY_CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
/** 16 characters of 32 symbols: 80 random bits. */
export const RECOVERY_CODE_LENGTH = 16;

/** Error codes the API returns in `{ code }`, so clients can show a translated message. */
export const AuthErrorCode = {
  InvalidInput: "invalid_input",
  UsernameTaken: "username_taken",
  InvalidCredentials: "invalid_credentials",
  InvalidRecoveryCode: "invalid_recovery_code",
  ProviderNotConfigured: "provider_not_configured",
  Unauthorized: "unauthorized",
  TooManyRequests: "too_many_requests",
} as const;
export type AuthErrorCode = (typeof AuthErrorCode)[keyof typeof AuthErrorCode];

/** Which optional sign-in methods the server has set up, and what the client needs to show them. */
export interface AuthProviders {
  googleClientId: string | null;
  telegramBotUsername: string | null;
}

/** A signed-in device, for the list where other devices can be signed out. */
export interface SessionInfo {
  id: string;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  /** The session making the request. */
  current: boolean;
}
