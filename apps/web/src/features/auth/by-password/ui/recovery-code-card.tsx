import { Copy, KeyRound } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";

interface RecoveryCodeCardProps {
  code: string;
  onDone: () => void;
}

/** Shows a new recovery code once. Moving on needs a tick that it was saved. */
export function RecoveryCodeCard({ code, onDone }: RecoveryCodeCardProps) {
  const { t } = useTranslation();
  const id = useId();
  const [saved, setSaved] = useState(false);

  return (
    <div className="grid gap-4">
      <div className="grid justify-items-center gap-2 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
          <KeyRound className="size-6" />
        </span>
        <p className="text-lg font-bold">{t("recovery.title")}</p>
        <p className="text-sm text-muted-foreground">{t("recovery.text")}</p>
      </div>
      <div className="flex items-center gap-2 rounded-2xl border bg-muted/50 p-3">
        <code className="flex-1 select-all text-center font-mono text-lg font-semibold tracking-wider">
          {code}
        </code>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("recovery.copy")}
          title={t("recovery.copy")}
          onClick={() =>
            void navigator.clipboard
              .writeText(code)
              .then(() => toast.success(t("recovery.copied")))
              .catch(() => toast.error(t("share.copyFailed")))
          }
        >
          <Copy />
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("recovery.warning")}</p>
      <label htmlFor={id} className="flex items-center gap-3 text-sm font-medium">
        <input
          id={id}
          type="checkbox"
          checked={saved}
          onChange={(event) => setSaved(event.target.checked)}
          className="size-5 accent-primary"
        />
        {t("recovery.saved")}
      </label>
      <Button variant="cta" disabled={!saved} onClick={onDone} className="h-13 text-base font-bold">
        {t("recovery.continue")}
      </Button>
    </div>
  );
}
