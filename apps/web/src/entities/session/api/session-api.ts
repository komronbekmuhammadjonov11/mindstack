import type {
  AuthProviders,
  AuthResponse,
  AuthUser,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  SessionInfo,
  TelegramLoginInput,
} from "@flashcard/shared";
import { apiRequest } from "@/shared/api";

// Sign-in calls send no access token: the refresh cookie is what identifies the session.
const open = { auth: false } as const;

export const sessionApi = {
  register: (body: RegisterInput) =>
    apiRequest<AuthResponse>("/auth/register", { ...open, method: "POST", body }),
  login: (body: LoginInput) =>
    apiRequest<AuthResponse>("/auth/login", { ...open, method: "POST", body }),
  google: (credential: string) =>
    apiRequest<AuthResponse>("/auth/google", { ...open, method: "POST", body: { credential } }),
  telegram: (body: TelegramLoginInput) =>
    apiRequest<AuthResponse>("/auth/telegram", { ...open, method: "POST", body }),
  refresh: () => apiRequest<AuthResponse>("/auth/refresh", { ...open, method: "POST" }),
  logout: () => apiRequest<void>("/auth/logout", { ...open, method: "POST" }),
  me: () => apiRequest<AuthUser>("/auth/me"),
  providers: () => apiRequest<AuthProviders>("/auth/providers", open),
  verifyEmail: (token: string) =>
    apiRequest<void>("/auth/verify-email", { ...open, method: "POST", body: { token } }),
  sessions: () => apiRequest<SessionInfo[]>("/auth/sessions"),
  revokeSession: (id: string) => apiRequest<void>(`/auth/sessions/${id}`, { method: "DELETE" }),
  revokeOtherSessions: () => apiRequest<void>("/auth/sessions/revoke-others", { method: "POST" }),
  resendVerification: () => apiRequest<void>("/auth/resend-verification", { method: "POST" }),
  forgotPassword: (body: ForgotPasswordInput) =>
    apiRequest<void>("/auth/forgot-password", { ...open, method: "POST", body }),
  resetPassword: (body: ResetPasswordInput) =>
    apiRequest<void>("/auth/reset-password", { ...open, method: "POST", body }),
};
