import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { sessionApi, signedIn } from "@/entities/session";
import { errorMessage } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { authInputClass, UsernameField } from "./password-auth-form";
import { RecoveryCodeCard } from "./recovery-code-card";

/** Forgotten password: a new one with the recovery code. Then the new code is shown. */
export function RecoverForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [newCode, setNewCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await sessionApi.recover({ username, recoveryCode: code, password });
      signedIn(result);
      setNewCode(result.recoveryCode);
    } catch (failure) {
      setError(errorMessage(failure, t));
      setBusy(false);
    }
  }

  if (newCode) return <RecoveryCodeCard code={newCode} onDone={onDone} />;

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <p className="text-sm text-muted-foreground">{t("recovery.recoverText")}</p>
      <UsernameField id={`${id}-username`} value={username} onChange={setUsername} />
      <div className="grid gap-2">
        <Label htmlFor={`${id}-code`}>{t("recovery.code")}</Label>
        <Input
          id={`${id}-code`}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="XXXX-XXXX-XXXX-XXXX"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          className={`${authInputClass} font-mono tracking-wider`}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-password`}>{t("auth.newPassword")}</Label>
        <Input
          id={`${id}-password`}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
          className={authInputClass}
        />
        <p className="text-xs text-muted-foreground">{t("auth.passwordHint")}</p>
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" variant="cta" disabled={busy} className="h-13 text-base font-bold">
        {t("auth.setPassword")}
      </Button>
    </form>
  );
}
