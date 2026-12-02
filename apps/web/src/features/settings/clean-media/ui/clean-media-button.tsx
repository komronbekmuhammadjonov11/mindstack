import { ImageOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { findUnusedMedia, removeUnusedMedia, type UnusedMedia } from "../api/clean-media";

function formatSize(bytes: number, locale: string): string {
  const megabytes = bytes / 1024 / 1024;
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: megabytes >= 1 ? "megabyte" : "kilobyte",
    maximumFractionDigits: 1,
  }).format(megabytes >= 1 ? megabytes : bytes / 1024);
}

/** Shown only when some images are no longer used by any card. */
export function CleanMediaButton() {
  const { t, i18n } = useTranslation();
  const [unused, setUnused] = useState<UnusedMedia | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void findUnusedMedia().then(setUnused);
  }, []);

  if (!unused || unused.ids.length === 0) return null;

  async function handleClick() {
    setBusy(true);
    try {
      const removed = await removeUnusedMedia();
      toast.success(t("data.cleanDone", { count: removed }));
      setUnused(await findUnusedMedia());
    } catch {
      toast.error(t("common.saveError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      variant="outline"
      className="h-auto min-h-11 rounded-full py-2"
      disabled={busy}
      onClick={() => void handleClick()}
    >
      <ImageOff />
      <span className="text-pretty">
        {t("data.clean", {
          count: unused.ids.length,
          size: formatSize(unused.bytes, i18n.language),
        })}
      </span>
    </Button>
  );
}
