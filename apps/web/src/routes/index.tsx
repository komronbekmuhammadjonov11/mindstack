import type { Deck } from "@flashcard/shared";
import { createFileRoute } from "@tanstack/react-router";
import { Layers, Plus, Trash2 } from "lucide-react";
import { type ComponentProps, lazy, Suspense, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteDeck, restoreDeck, useDecks } from "@/db/decks";

export const Route = createFileRoute("/")({ component: DecksPage });

// The dialog and drawer code is only needed on first open, so it is loaded separately.
const loadNewDeckDialog = () => import("@/components/new-deck-dialog");
const NewDeckDialog = lazy(async () => ({ default: (await loadNewDeckDialog()).NewDeckDialog }));

function DecksPage() {
  const decks = useDecks();
  const [dialogOpen, setDialogOpen] = useState(false);
  // Start loading as soon as the button is touched, so the dialog is ready by the time it is pressed.
  const createButtonProps = {
    onClick: () => setDialogOpen(true),
    onPointerEnter: () => void loadNewDeckDialog(),
    onFocus: () => void loadNewDeckDialog(),
  };

  return (
    <>
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Decklar</h1>
        {decks && decks.length > 0 && (
          <Button {...createButtonProps} className="h-10 px-3.5">
            <Plus />
            Yangi deck
          </Button>
        )}
      </header>

      {/* `undefined` = the database is still being read. That takes a few milliseconds, so render nothing. */}
      {decks?.length === 0 && <EmptyState createButtonProps={createButtonProps} />}

      {decks && decks.length > 0 && (
        <ul className="grid gap-2">
          {decks.map((deck) => (
            <DeckRow key={deck.id} deck={deck} />
          ))}
        </ul>
      )}

      <Suspense>{dialogOpen && <NewDeckDialog open onOpenChange={setDialogOpen} />}</Suspense>
    </>
  );
}

function DeckRow({ deck }: { deck: Deck }) {
  async function handleDelete() {
    await deleteDeck(deck.id);
    toast(`"${deck.name}" o'chirildi`, {
      action: { label: "Qaytarish", onClick: () => void restoreDeck(deck.id) },
    });
  }

  return (
    <li className="flex animate-in items-center gap-3 rounded-xl border bg-card py-2 pr-2 pl-4 duration-200 fade-in slide-in-from-bottom-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
        <Layers className="size-4.5" />
      </span>
      <span className="min-w-0 flex-1 truncate font-medium">{deck.name}</span>
      <Button
        variant="ghost"
        size="icon"
        onClick={handleDelete}
        aria-label={`"${deck.name}" deckini o'chirish`}
        className="size-11 text-muted-foreground"
      >
        <Trash2 />
      </Button>
    </li>
  );
}

function EmptyState({ createButtonProps }: { createButtonProps: ComponentProps<typeof Button> }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
        <Layers className="size-7" />
      </span>
      <div className="grid gap-1">
        <h2 className="text-lg font-semibold">Hali deck yo'q</h2>
        <p className="max-w-xs text-sm text-muted-foreground">
          Birinchi deckingizni yarating va unga kartalar qo'shing.
        </p>
      </div>
      <Button {...createButtonProps} className="h-11 px-5 text-base">
        <Plus />
        Deck yaratish
      </Button>
    </div>
  );
}
