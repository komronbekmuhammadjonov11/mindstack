import { Trash2 } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "@/entities/session";
import { CleanMediaButton } from "@/features/settings/clean-media";
import { ExportDataButton } from "@/features/settings/export-data";
import { Button } from "@/shared/ui/button";

const DeleteAccountDialog = lazy(async () => ({
  default: (await import("@/features/auth/delete-account")).DeleteAccountDialog,
}));

/** A full backup and image cleanup for everyone; deleting the account for those who have one. */
export function DataSection() {
  const { t } = useTranslation();
  const signedIn = useSession((state) => state.user !== null);
  const [deleting, setDeleting] = useState(false);

  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">{t("data.exportText")}</p>
      <ExportDataButton />
      <CleanMediaButton />
      {signedIn && (
        <>
          <Button
            variant="ghost"
            className="h-11 rounded-full text-destructive hover:text-destructive"
            onClick={() => setDeleting(true)}
          >
            <Trash2 />
            {t("data.deleteAccount")}
          </Button>
          <Suspense>{deleting && <DeleteAccountDialog open onOpenChange={setDeleting} />}</Suspense>
        </>
      )}
    </div>
  );
}
