import { useRegisterSW } from "virtual:pwa-register/react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

/** Registers the service worker and offers to update when a new version is available. */
export function PwaUpdate() {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (!needRefresh) return;
    // The fixed id replaces the toast in place if the language changes while it is shown.
    toast(t("pwa.updateReady"), {
      id: "pwa-update",
      duration: Number.POSITIVE_INFINITY,
      action: { label: t("pwa.update"), onClick: () => void updateServiceWorker(true) },
    });
  }, [needRefresh, updateServiceWorker, t]);

  return null;
}
