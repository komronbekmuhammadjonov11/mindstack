import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { sessionApi } from "@/entities/session";
import { errorMessage } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";
import { authInputClass } from "./password-auth-form";
import { RecoveryCodeCard } from "./recovery-code-card";

interface RecoveryCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** A new recovery code for a user who lost theirs. The old code stops working. */
export function RecoveryCodeDialog({ open, onOpenChange }: RecoveryCodeDialogProps) {
  const { t } = useTranslation();
  const id = useId();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      setCode((await sessionApi.newRecoveryCode({ password })).recoveryCode);
    } catch (failure) {
      setError(errorMessage(failure, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("recovery.newTitle")}
      description={code ? undefined : t("recovery.newText")}
    >
      {code ? (
        <RecoveryCodeCard code={code} onDone={() => onOpenChange(false)} />
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor={`${id}-password`}>{t("auth.password")}</Label>
            <Input
              id={`${id}-password`}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              autoFocus
              className={authInputClass}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" variant="cta" disabled={busy} className="h-12 text-base font-bold">
            {t("recovery.generate")}
          </Button>
        </form>
      )}
    </ResponsiveDialog>
  );
}
