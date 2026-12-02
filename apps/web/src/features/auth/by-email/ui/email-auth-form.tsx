import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { sessionApi, signedIn } from "@/entities/session";
import { errorMessage } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

interface EmailAuthFormProps {
  mode: "signIn" | "register";
  onDone: () => void;
}

export function EmailAuthForm({ mode, onDone }: EmailAuthFormProps) {
  const { t } = useTranslation();
  const id = useId();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "register") {
        signedIn(
          await sessionApi.register({
            email,
            password,
            displayName: displayName.trim() || undefined,
          }),
        );
        toast.success(t("auth.verificationSent", { email }));
      } else {
        signedIn(await sessionApi.login({ email, password }));
      }
      onDone();
    } catch (failure) {
      setError(errorMessage(failure, t));
      setBusy(false);
    }
  }

  const inputClass = "h-12 rounded-2xl px-4 text-base md:text-base";

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      {mode === "register" && (
        <div className="grid gap-2">
          <Label htmlFor={`${id}-name`}>{t("auth.name")}</Label>
          <Input
            id={`${id}-name`}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            autoComplete="name"
            maxLength={80}
            className={inputClass}
          />
        </div>
      )}
      <div className="grid gap-2">
        <Label htmlFor={`${id}-email`}>{t("auth.email")}</Label>
        <Input
          id={`${id}-email`}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          inputMode="email"
          required
          className={inputClass}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-password`}>{t("auth.password")}</Label>
        <Input
          id={`${id}-password`}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          minLength={mode === "register" ? 8 : 1}
          required
          className={inputClass}
        />
        {mode === "register" && (
          <p className="text-xs text-muted-foreground">{t("auth.passwordHint")}</p>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" variant="cta" disabled={busy} className="h-13 text-base font-bold">
        {t(mode === "register" ? "auth.register" : "auth.signIn")}
      </Button>
    </form>
  );
}
