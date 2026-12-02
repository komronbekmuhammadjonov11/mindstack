import type { SharedDeck } from "@flashcard/shared";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { copySharedDeck } from "../api/copy-shared-deck";

export function CopySharedDeckButton({
  shared,
  onCopied,
}: {
  shared: SharedDeck;
  onCopied: (deckId: string) => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    try {
      const deckId = await copySharedDeck(shared);
      toast.success(t("sharedDeck.copied"));
      onCopied(deckId);
    } catch {
      toast.error(t("common.saveError"));
      setBusy(false);
    }
  }

  return (
    <Button
      variant="cta"
      className="h-12 text-base"
      disabled={busy}
      onClick={() => void handleClick()}
    >
      <Plus />
      {busy ? t("sharedDeck.copying") : t("sharedDeck.copy")}
    </Button>
  );
}
