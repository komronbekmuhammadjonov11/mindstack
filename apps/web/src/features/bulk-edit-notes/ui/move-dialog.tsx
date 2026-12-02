import { useTranslation } from "react-i18next";
import { DeckAvatar, flattenDeckTree, useDecks } from "@/entities/deck";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";

interface MoveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (deckId: string) => void;
}

export function MoveDialog({ open, onOpenChange, onPick }: MoveDialogProps) {
  const { t } = useTranslation();
  const decks = useDecks() ?? [];

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange} title={t("browse.moveTitle")}>
      <ul className="-mx-1 grid max-h-[60dvh] gap-1 overflow-y-auto px-1 pb-1">
        {flattenDeckTree(decks).map(({ deck, depth }) => (
          <li key={deck.id}>
            <button
              type="button"
              onClick={() => onPick(deck.id)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
              style={{ paddingLeft: `${0.75 + depth * 1.25}rem` }}
            >
              <DeckAvatar name={deck.name} className="size-9 text-base" />
              <span className="min-w-0 flex-1 truncate font-medium">{deck.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </ResponsiveDialog>
  );
}
