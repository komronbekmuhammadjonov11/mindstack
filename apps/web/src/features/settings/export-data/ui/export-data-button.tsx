import { Download } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { saveFile } from "@/shared/lib/save-file";
import { Button } from "@/shared/ui/button";
import { exportData } from "../api/export-data";

export function ExportDataButton() {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    try {
      const date = new Date().toISOString().slice(0, 10);
      saveFile(await exportData(), `mindstack-${date}.json`);
    } catch {
      toast.error(t("data.exportError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      variant="outline"
      className="h-11 rounded-full"
      disabled={busy}
      onClick={() => void handleClick()}
    >
      <Download />
      {t("data.export")}
    </Button>
  );
}
