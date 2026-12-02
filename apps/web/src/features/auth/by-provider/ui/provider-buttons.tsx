import type { AuthProviders, AuthResponse } from "@flashcard/shared";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { sessionApi, signedIn } from "@/entities/session";
import { errorMessage } from "@/shared/api";
import { GoogleButton } from "./google-button";
import { TelegramButton } from "./telegram-button";

/** Google and Telegram sign-in, shown only for providers the server has set up. */
export function ProviderButtons({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const [providers, setProviders] = useState<AuthProviders | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Offline or an older server: simply show no provider buttons.
    sessionApi.providers().then(setProviders, () => setProviders(null));
  }, []);

  async function finish(request: Promise<AuthResponse>) {
    setError(null);
    try {
      signedIn(await request);
      onDone();
    } catch (failure) {
      setError(errorMessage(failure, t));
    }
  }

  if (!providers?.googleClientId && !providers?.telegramBotUsername) return null;

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3 text-xs font-medium text-muted-foreground uppercase">
        <span className="h-px flex-1 bg-border" />
        {t("auth.or")}
        <span className="h-px flex-1 bg-border" />
      </div>
      {providers.googleClientId && (
        <GoogleButton
          clientId={providers.googleClientId}
          onCredential={(credential) => void finish(sessionApi.google(credential))}
        />
      )}
      {providers.telegramBotUsername && (
        <TelegramButton
          botUsername={providers.telegramBotUsername}
          onAuth={(user) => void finish(sessionApi.telegram(user))}
        />
      )}
      {error && (
        <p role="alert" className="text-center text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
