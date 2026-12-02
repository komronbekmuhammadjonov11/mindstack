import type { Deck } from "@flashcard/shared";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { deleteDeckTree, restoreDeckTree } from "../api/delete-deck-tree";

/** Deletes right away and offers an undo in a toast, instead of asking for confirmation first. */
export function useDeleteDeck() {
  const { t } = useTranslation();

  return async (deck: Deck) => {
    const at = await deleteDeckTree(deck.id);
    toast(t("decks.deleted", { name: deck.name }), {
      action: { label: t("common.undo"), onClick: () => void restoreDeckTree(at) },
    });
  };
}
