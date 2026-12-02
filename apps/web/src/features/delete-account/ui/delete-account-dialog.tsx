import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { signedOut } from "@/entities/session";
import { apiRequest, errorMessage } from "@/shared/api";
import { wipeLocalData } from "@/shared/sync";
import { Button } from "@/shared/ui/button";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Permanently deletes the account on the server, then clears this device. */
export function DeleteAccountDialog({ open, onOpenChange }: DeleteAccountDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await apiRequest<void>("/account", { method: "DELETE" });
      await wipeLocalData();
      signedOut();
      toast(t("data.accountDeleted"));
      void navigate({ to: "/" });
    } catch (error) {
      toast.error(errorMessage(error, t));
      setBusy(false);
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("data.deleteTitle")}
      description={t("data.deleteText")}
    >
      <div className="grid gap-3">
        <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {t("data.deleteWarning")}
        </p>
        <Button
          variant="destructive"
          disabled={busy}
          className="h-12 rounded-full text-base"
          onClick={() => void confirm()}
        >
          {t("data.deleteConfirm")}
        </Button>
        <Button
          variant="ghost"
          disabled={busy}
          className="h-11 rounded-full"
          onClick={() => onOpenChange(false)}
        >
          {t("data.cancel")}
        </Button>
      </div>
    </ResponsiveDialog>
  );
}
