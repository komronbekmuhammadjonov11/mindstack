import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { sessionApi, signedIn } from "@/entities/session";
import { errorMessage } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { RecoveryCodeCard } from "./recovery-code-card";

interface PasswordAuthFormProps {
  mode: "signIn" | "register";
  onDone: () => void;
}

export const authInputClass = "h-12 rounded-2xl px-4 text-base md:text-base";

/** Username and password. After sign-up it shows the recovery code before moving on. */
export function PasswordAuthForm({ mode, onDone }: PasswordAuthFormProps) {
  const { t } = useTranslation();
  const id = useId();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "register") {
        const result = await sessionApi.register({
          username,
          password,
          displayName: displayName.trim() || undefined,
        });
        signedIn(result);
        setRecoveryCode(result.recoveryCode);
      } else {
        signedIn(await sessionApi.login({ username, password }));
        onDone();
      }
    } catch (failure) {
      setError(errorMessage(failure, t));
      setBusy(false);
    }
  }

  if (recoveryCode) return <RecoveryCodeCard code={recoveryCode} onDone={onDone} />;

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
            className={authInputClass}
          />
        </div>
      )}
      <UsernameField
        id={`${id}-username`}
        value={username}
        onChange={setUsername}
        hint={mode === "register"}
      />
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
          className={authInputClass}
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

interface UsernameFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  hint?: boolean;
}

export function UsernameField({ id, value, onChange, hint }: UsernameFieldProps) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{t("auth.username")}</Label>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        pattern="[A-Za-z0-9_]{3,32}"
        title={t("auth.usernameHint")}
        required
        className={authInputClass}
      />
      {hint && <p className="text-xs text-muted-foreground">{t("auth.usernameHint")}</p>}
    </div>
  );
}
