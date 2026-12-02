import { Check, Layers } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DeckAvatar, flattenDeckTree, useDecks } from "@/entities/deck";
import { cn } from "@/shared/lib/utils";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";
import { setStudyScope } from "../model/study-scope";

interface ScopeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string | null;
  /** Cards due today per deck (including sub-decks), and for all decks under the key "all". */
  due: ReadonlyMap<string, number>;
}

export function ScopeDialog({ open, onOpenChange, value, due }: ScopeDialogProps) {
  const { t } = useTranslation();
  const decks = useDecks() ?? [];

  function choose(deckId: string | null) {
    setStudyScope(deckId);
    onOpenChange(false);
  }

  const options = [
    { id: null, name: t("learn.allDecks"), depth: 0 },
    ...flattenDeckTree(decks).map(({ deck, depth }) => ({ id: deck.id, name: deck.name, depth })),
  ];

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange} title={t("learn.chooseScope")}>
      <ul className="-mx-1 grid max-h-[60dvh] gap-1 overflow-y-auto px-1 pb-1">
        {options.map((option) => {
          const selected = option.id === value;
          const count = due.get(option.id ?? "all") ?? 0;
          return (
            <li key={option.id ?? "all"}>
              <button
                type="button"
                onClick={() => choose(option.id)}
                aria-pressed={selected}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring",
                  selected && "bg-accent hover:bg-accent",
                )}
                style={{ paddingLeft: `${0.75 + option.depth * 1.25}rem` }}
              >
                {option.id ? (
                  <DeckAvatar name={option.name} className="size-9 text-base" />
                ) : (
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <Layers className="size-4.5" />
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate font-medium">{option.name}</span>
                {count > 0 && (
                  <span className="text-sm font-semibold text-primary tabular-nums">{count}</span>
                )}
                {selected && <Check className="size-4.5 text-primary" />}
              </button>
            </li>
          );
        })}
      </ul>
    </ResponsiveDialog>
  );
}
