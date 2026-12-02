import { z } from "zod";

/** Emails are compared case-insensitively, so they are always stored lowercased. */
export const emailSchema = z
  .email()
  .max(254)
  .transform((email) => email.trim().toLowerCase());

export const passwordSchema = z.string().min(8).max(200);

export const registerInputSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(1).max(80).optional(),
});
export type RegisterInput = z.input<typeof registerInputSchema>;

export const loginInputSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
});
export type LoginInput = z.input<typeof loginInputSchema>;

/** The ID token Google Identity Services returns to the page. */
export const googleLoginInputSchema = z.object({ credential: z.string().min(1).max(4096) });
export type GoogleLoginInput = z.input<typeof googleLoginInputSchema>;

/** Exactly what the Telegram Login Widget passes to its callback. */
export const telegramLoginInputSchema = z.object({
  id: z.number().int(),
  first_name: z.string().max(256).optional(),
  last_name: z.string().max(256).optional(),
  username: z.string().max(64).optional(),
  photo_url: z.string().max(1024).optional(),
  auth_date: z.number().int(),
  hash: z.string().regex(/^[a-f0-9]{64}$/),
});
export type TelegramLoginInput = z.input<typeof telegramLoginInputSchema>;

export const forgotPasswordInputSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.input<typeof forgotPasswordInputSchema>;

export const resetPasswordInputSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});
export type ResetPasswordInput = z.input<typeof resetPasswordInputSchema>;

export const verifyEmailInputSchema = z.object({ token: z.string().min(20).max(200) });
export type VerifyEmailInput = z.input<typeof verifyEmailInputSchema>;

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
