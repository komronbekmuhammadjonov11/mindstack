import { AuthErrorCode } from "@flashcard/shared";
import type { TFunction } from "i18next";
import { ApiError, NetworkError } from "./http";

/** A translated, user-facing message for anything an API call can throw. */
export function errorMessage(error: unknown, t: TFunction): string {
  if (error instanceof NetworkError) return t("apiError.network");
  if (error instanceof ApiError) {
    if (error.status === 429) return t("apiError.tooManyRequests");
    switch (error.code) {
      case AuthErrorCode.InvalidCredentials:
        return t("apiError.invalidCredentials");
      case AuthErrorCode.UsernameTaken:
        return t("apiError.usernameTaken");
      case AuthErrorCode.InvalidRecoveryCode:
        return t("apiError.invalidRecoveryCode");
      case AuthErrorCode.InvalidInput:
        return t("apiError.invalidInput");
      case AuthErrorCode.ProviderNotConfigured:
        return t("apiError.providerNotConfigured");
    }
  }
  return t("apiError.generic");
}
