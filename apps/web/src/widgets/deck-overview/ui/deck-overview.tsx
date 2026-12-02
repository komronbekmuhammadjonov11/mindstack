import type { Deck } from "@flashcard/shared";
import { queueCounts, studyDayStart } from "@flashcard/srs";
import { Link } from "@tanstack/react-router";
import { MoreVertical, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { cardTotals, QueueCountsView, studyQueueFor, useStudyData } from "@/entities/card";
import { DeckAvatar, type DeckNode, flattenDeckTree, subtreeIds, useDecks } from "@/entities/deck";
import { useDeckConfig } from "@/entities/deck-config";
import { useDeleteDeck } from "@/features/delete-deck";
import { useNow } from "@/shared/lib/use-now";
import { buttonVariants } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { ProgressBar } from "@/shared/ui/progress-bar";

// Dialogs are only needed once a menu item is chosen, so their code loads on demand.
const CreateDeckDialog = lazy(async () => ({
  default: (await import("@/features/create-deck")).CreateDeckDialog,
}));
const RenameDeckDialog = lazy(async () => ({
  default: (await import("@/features/rename-deck")).RenameDeckDialog,
}));

interface DeckSummary {
  counts: { new: number; learning: number; review: number };
  due: number;
  total: number;
  learned: number;
}

/** The deck tree. Each deck's numbers include its sub-decks. */
export function DeckOverview() {
  const decks = useDecks();
  const config = useDeckConfig();
  const now = useNow(30_000);
  const data = useStudyData(studyDayStart(now));
  const deleteDeck = useDeleteDeck();
  const [renaming, setRenaming] = useState<Deck | null>(null);
  const [addingTo, setAddingTo] = useState<string | null>(null);

  if (!decks || !data) return null;

  const summaries = new Map<string, DeckSummary>(
    decks.map((deck) => {
      const ids = subtreeIds(decks, deck.id);
      const counts = queueCounts(studyQueueFor(ids, data, config, now));
      const { total, learned } = cardTotals(data, ids);
      return [
        deck.id,
        { counts, due: counts.new + counts.learning + counts.review, total, learned },
      ];
    }),
  );

  return (
    <>
      <ul className="grid gap-2.5">
        {flattenDeckTree(decks).map((node) => {
          const summary = summaries.get(node.deck.id);
          return summary ? (
            <DeckRow
              key={node.deck.id}
              node={node}
              summary={summary}
              onRename={() => setRenaming(node.deck)}
              onAddSubdeck={() => setAddingTo(node.deck.id)}
              onDelete={() => void deleteDeck(node.deck)}
            />
          ) : null;
        })}
      </ul>

      <Suspense>
        {renaming && (
          <RenameDeckDialog
            deck={renaming}
            open
            onOpenChange={(open) => !open && setRenaming(null)}
          />
        )}
        {addingTo && (
          <CreateDeckDialog
            open
            parentId={addingTo}
            onOpenChange={(open) => !open && setAddingTo(null)}
          />
        )}
      </Suspense>
    </>
  );
}

interface DeckRowProps {
  node: DeckNode;
  summary: DeckSummary;
  onRename: () => void;
  onAddSubdeck: () => void;
  onDelete: () => void;
}

function DeckRow({ node, summary, onRename, onAddSubdeck, onDelete }: DeckRowProps) {
  const { t } = useTranslation();
  const { deck, depth } = node;

  return (
    <li
      className="flex animate-in items-center gap-1 rounded-2xl border bg-card py-2 pr-1.5 shadow-xs duration-200 fade-in slide-in-from-bottom-1"
      style={{ marginLeft: `${depth * 1.25}rem`, paddingLeft: "0.75rem" }}
    >
      <Link
        to="/decks/$deckId"
        params={{ deckId: deck.id }}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1 pr-2 outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <DeckAvatar name={deck.name} />
        <span className="grid min-w-0 flex-1 gap-1">
          <span className="truncate font-semibold">{deck.name}</span>
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            {t("deck.cardCount", { count: summary.total })}
            {summary.due > 0 && <QueueCountsView counts={summary.counts} className="gap-1.5" />}
          </span>
          <ProgressBar
            value={summary.total ? summary.learned / summary.total : 0}
            label={t("deck.learnedShare", { learned: summary.learned, total: summary.total })}
            className="h-1"
          />
        </span>
      </Link>
      {summary.due > 0 && (
        <Link
          to="/study/$deckId"
          params={{ deckId: deck.id }}
          aria-label={t("deck.studyNamed", { name: deck.name })}
          className={buttonVariants({
            variant: "cta",
            size: "icon",
            className: "size-10 shadow-md",
          })}
        >
          <Play className="fill-current" />
        </Link>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={t("deck.menu", { name: deck.name })}
          className={buttonVariants({
            variant: "ghost",
            size: "icon",
            className: "size-10 text-muted-foreground",
          })}
        >
          <MoreVertical />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-48">
          <DropdownMenuItem onClick={onRename}>
            <Pencil />
            {t("deck.rename")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onAddSubdeck}>
            <Plus />
            {t("deck.addSubdeck")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <Trash2 />
            {t("deck.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
