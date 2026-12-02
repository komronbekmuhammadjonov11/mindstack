import type { Deck } from "@flashcard/shared";
import { Layers } from "lucide-react";
import type { ReactNode } from "react";

interface DeckRowProps {
  deck: Deck;
  /** Controls shown at the end of the row. Passed in so this entity does not depend on features. */
  actions?: ReactNode;
}

export function DeckRow({ deck, actions }: DeckRowProps) {
  return (
    <li className="flex animate-in items-center gap-3 rounded-xl border bg-card py-2 pr-2 pl-4 duration-200 fade-in slide-in-from-bottom-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
        <Layers className="size-4.5" />
      </span>
      <span className="min-w-0 flex-1 truncate font-medium">{deck.name}</span>
      {actions}
    </li>
  );
}
