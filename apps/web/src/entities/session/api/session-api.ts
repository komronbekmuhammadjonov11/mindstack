import type {
  AuthProviders,
  AuthResponse,
  AuthUser,
  LoginInput,
  NewRecoveryCodeInput,
  RecoverInput,
  RecoveryCodeResponse,
  RecoveryResponse,
  RegisterInput,
  SessionInfo,
  TelegramLoginInput,
} from "@flashcard/shared";
import { apiRequest } from "@/shared/api";

// Sign-in calls send no access token: the refresh cookie is what identifies the session.
const open = { auth: false } as const;

export const sessionApi = {
  register: (body: RegisterInput) =>
    apiRequest<RecoveryResponse>("/auth/register", { ...open, method: "POST", body }),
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
  sessions: () => apiRequest<SessionInfo[]>("/auth/sessions"),
  revokeSession: (id: string) => apiRequest<void>(`/auth/sessions/${id}`, { method: "DELETE" }),
  revokeOtherSessions: () => apiRequest<void>("/auth/sessions/revoke-others", { method: "POST" }),
  recover: (body: RecoverInput) =>
    apiRequest<RecoveryResponse>("/auth/recover", { ...open, method: "POST", body }),
  newRecoveryCode: (body: NewRecoveryCodeInput) =>
    apiRequest<RecoveryCodeResponse>("/auth/recovery-code", { method: "POST", body }),
};
