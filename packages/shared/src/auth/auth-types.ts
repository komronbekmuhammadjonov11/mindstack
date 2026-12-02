// Plain types and constants only: the web app imports these, and zod must stay out of its bundle.

export type AuthProvider = "password" | "google" | "telegram";

export interface AuthUser {
  id: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  providers: AuthProvider[];
}

/** Returned by every sign-in endpoint. The refresh token travels separately, as an httpOnly cookie. */
export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

/** Error codes the API returns in `{ code }`, so clients can show a translated message. */
export const AuthErrorCode = {
  InvalidInput: "invalid_input",
  EmailTaken: "email_taken",
  InvalidCredentials: "invalid_credentials",
  InvalidToken: "invalid_token",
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
