import { queueCounts, studyDayStart } from "@flashcard/srs";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronRight, FileText, Pencil, Play, Plus, Trash2, Upload } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { estimateMinutes, QueueCountsView, studyQueueFor, useStudyData } from "@/entities/card";
import { ancestors, subtreeIds, useDeck, useDecks } from "@/entities/deck";
import { useDeckConfig } from "@/entities/deck-config";
import { useDeleteDeck } from "@/features/delete-deck";
import { useDeleteNote } from "@/features/delete-note";
import { useNow } from "@/shared/lib/use-now";
import { Button, buttonVariants } from "@/shared/ui/button";
import { NotFound } from "@/shared/ui/not-found";
import { useDeckNotes } from "../model/use-deck-notes";

const RenameDeckDialog = lazy(async () => ({
  default: (await import("@/features/rename-deck")).RenameDeckDialog,
}));

/** Rendering thousands of rows at once would be slow; the full card browser comes later. */
const PAGE_SIZE = 100;

export function DeckPage({ deckId }: { deckId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const deck = useDeck(deckId);
  const decks = useDecks();
  const config = useDeckConfig();
  const now = useNow(30_000);
  const data = useStudyData(studyDayStart(now));
  const notes = useDeckNotes(deckId);
  const deleteDeck = useDeleteDeck();
  const deleteNote = useDeleteNote();
  const [renaming, setRenaming] = useState(false);
  const [shown, setShown] = useState(PAGE_SIZE);

  if (deck === undefined || !decks || !data) return null;
  if (deck === null) return <NotFound title={t("deck.notFound")} />;

  const counts = queueCounts(studyQueueFor(subtreeIds(decks, deckId), data, config, now));
  const due = counts.new + counts.learning + counts.review;

  return (
    <>
      <header className="mb-6">
        <nav
          aria-label={t("deck.breadcrumb")}
          className="mb-1 flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
        >
          <Link to="/" className="hover:text-foreground">
            {t("decks.title")}
          </Link>
          {ancestors(decks, deckId).map((parent) => (
            <span key={parent.id} className="flex items-center gap-1">
              <ChevronRight className="size-3.5" />
              <Link
                to="/decks/$deckId"
                params={{ deckId: parent.id }}
                className="hover:text-foreground"
              >
                {parent.name}
              </Link>
            </span>
          ))}
        </nav>
        <div className="flex items-start justify-between gap-2">
          <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">{deck.name}</h1>
          <div className="flex shrink-0 gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-10"
              aria-label={t("deck.rename")}
              onClick={() => setRenaming(true)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-10 text-muted-foreground"
              aria-label={t("deck.delete")}
              onClick={async () => {
                await deleteDeck(deck);
                void navigate({ to: "/" });
              }}
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      </header>

      <section className="mb-4 grid gap-4 rounded-2xl border bg-card p-4 sm:flex sm:items-center sm:justify-between">
        <div className="grid gap-1">
          <QueueCountsView counts={counts} className="text-2xl" />
          <p className="text-sm text-muted-foreground">
            {due > 0
              ? t("today.estimate", { count: estimateMinutes(due, data) })
              : t("deck.nothingDue")}
          </p>
        </div>
        {due > 0 && (
          <Link
            to="/study/$deckId"
            params={{ deckId }}
            className={buttonVariants({ className: "h-12 px-6 text-base" })}
          >
            <Play className="fill-current" />
            {t("deck.study")}
          </Link>
        )}
      </section>

      <div className="mb-8 grid grid-cols-2 gap-2">
        <Link
          to="/decks/$deckId/add"
          params={{ deckId }}
          className={buttonVariants({ variant: "outline", className: "h-11 text-base" })}
        >
          <Plus />
          {t("deck.addCard")}
        </Link>
        <Link
          to="/decks/$deckId/import"
          params={{ deckId }}
          className={buttonVariants({ variant: "outline", className: "h-11 text-base" })}
        >
          <Upload />
          {t("deck.import")}
        </Link>
      </div>

      <section aria-labelledby="deck-notes-title">
        <h2 id="deck-notes-title" className="mb-3 text-lg font-semibold">
          {t("deck.notes", { count: notes?.reduce((sum, note) => sum + note.cardCount, 0) ?? 0 })}
        </h2>
        {notes?.length === 0 && (
          <p className="rounded-2xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
            {t("deck.noNotes")}
          </p>
        )}
        <ul className="grid gap-2">
          {notes?.slice(0, shown).map((note) => (
            <li key={note.id} className="flex items-center gap-1 rounded-xl border bg-card pr-1">
              <Link
                to="/notes/$noteId"
                params={{ noteId: note.id }}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-2.5 pl-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
              >
                <FileText className="size-4 shrink-0 text-muted-foreground" />
                <span className="grid min-w-0 flex-1">
                  <span className="truncate font-medium">{note.primary || "—"}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {[note.secondary, ...note.tags.map((tag) => `#${tag}`)]
                      .filter(Boolean)
                      .join("  ") || " "}
                  </span>
                </span>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                className="size-10 text-muted-foreground"
                aria-label={t("notes.delete")}
                onClick={() => void deleteNote(note.id)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
        {notes && notes.length > shown && (
          <Button
            variant="ghost"
            className="mt-2 h-11 w-full"
            onClick={() => setShown((n) => n + PAGE_SIZE)}
          >
            {t("deck.showMore", { count: notes.length - shown })}
          </Button>
        )}
      </section>

      <Suspense>
        {renaming && <RenameDeckDialog deck={deck} open onOpenChange={setRenaming} />}
      </Suspense>
    </>
  );
}
