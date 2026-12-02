import type { Deck } from "@flashcard/shared";
import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { deleteDeck, restoreDeck } from "@/entities/deck";
import { Button } from "@/shared/ui/button";

/** Deletes right away and offers an undo in a toast, instead of asking for confirmation first. */
export function DeleteDeckButton({ deck }: { deck: Deck }) {
  const { t } = useTranslation();

  async function handleDelete() {
    await deleteDeck(deck.id);
    toast(t("decks.deleted", { name: deck.name }), {
      action: { label: t("decks.undo"), onClick: () => void restoreDeck(deck.id) },
    });
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleDelete}
      aria-label={t("decks.deleteLabel", { name: deck.name })}
      className="size-11 text-muted-foreground"
    >
      <Trash2 />
    </Button>
  );
}
