import { MailCheck } from "lucide-react";
import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { sessionApi } from "@/entities/session";
import { errorMessage } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

export function ForgotPasswordForm() {
  const { t } = useTranslation();
  const id = useId();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await sessionApi.forgotPassword({ email });
      setSent(true);
    } catch (failure) {
      setError(errorMessage(failure, t));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl border bg-card p-6 text-center">
        <MailCheck className="size-10 text-primary" />
        <p className="font-medium">{t("auth.resetSent", { email })}</p>
        <p className="text-sm text-muted-foreground">{t("auth.checkSpam")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <p className="text-sm text-muted-foreground">{t("auth.forgotText")}</p>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-email`}>{t("auth.email")}</Label>
        <Input
          id={`${id}-email`}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
          className="h-12 rounded-2xl px-4 text-base md:text-base"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" variant="cta" disabled={busy} className="h-13 text-base font-bold">
        {t("auth.sendResetLink")}
      </Button>
    </form>
  );
}
