import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { addSampleDeck } from "../api/add-sample-deck";

export function AddSampleDeckButton({ onAdded }: { onAdded?: (deckId: string) => void }) {
  const { t, i18n } = useTranslation();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    try {
      onAdded?.(await addSampleDeck(i18n.language));
    } catch {
      toast.error(t("common.saveError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      variant="outline"
      onClick={handleClick}
      disabled={busy}
      className="h-11 rounded-full px-5 text-base"
    >
      <Sparkles />
      {t("sampleDeck.add")}
    </Button>
  );
}
