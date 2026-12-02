import type { Deck } from "@flashcard/shared";
import { queueCounts, studyDayStart } from "@flashcard/srs";
import { Link } from "@tanstack/react-router";
import { CalendarCheck, Layers, MoreHorizontal, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { estimateMinutes, QueueCountsView, studyQueueFor, useStudyData } from "@/entities/card";
import { type DeckNode, flattenDeckTree, subtreeIds, useDecks } from "@/entities/deck";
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

// Dialogs are only needed once a menu item is chosen, so their code loads on demand.
const CreateDeckDialog = lazy(async () => ({
  default: (await import("@/features/create-deck")).CreateDeckDialog,
}));
const RenameDeckDialog = lazy(async () => ({
  default: (await import("@/features/rename-deck")).RenameDeckDialog,
}));

/** Today's workload and the deck tree with per-deck counts (each including its sub-decks). */
export function DeckOverview() {
  const { t } = useTranslation();
  const decks = useDecks();
  const config = useDeckConfig();
  const now = useNow(30_000);
  const data = useStudyData(studyDayStart(now));
  const deleteDeck = useDeleteDeck();
  const [renaming, setRenaming] = useState<Deck | null>(null);
  const [addingTo, setAddingTo] = useState<string | null>(null);

  if (!decks || !data) return null;

  const nodes = flattenDeckTree(decks);
  const counts = new Map(
    nodes.map(({ deck }) => [
      deck.id,
      queueCounts(studyQueueFor(subtreeIds(decks, deck.id), data, config, now)),
    ]),
  );
  const dueOf = (id: string) => {
    const c = counts.get(id);
    return c ? c.new + c.learning + c.review : 0;
  };
  // Sub-decks are already counted in their parents, so only top-level decks are summed.
  const totalDue = nodes
    .filter((node) => node.depth === 0)
    .reduce((sum, node) => sum + dueOf(node.deck.id), 0);

  return (
    <>
      <section className="mb-6 flex items-center gap-4 rounded-2xl border bg-card p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
          <CalendarCheck className="size-5.5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-semibold">
            {totalDue > 0 ? t("today.due", { count: totalDue }) : t("today.allDone")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {totalDue > 0
              ? t("today.estimate", { count: estimateMinutes(totalDue, data) })
              : t("today.reviewed", { count: data.todayLogs.length })}
          </p>
        </div>
      </section>

      <ul className="grid gap-2">
        {nodes.map((node) => (
          <DeckRow
            key={node.deck.id}
            node={node}
            counts={counts.get(node.deck.id) ?? { new: 0, learning: 0, review: 0 }}
            due={dueOf(node.deck.id)}
            onRename={() => setRenaming(node.deck)}
            onAddSubdeck={() => setAddingTo(node.deck.id)}
            onDelete={() => void deleteDeck(node.deck)}
          />
        ))}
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
  counts: { new: number; learning: number; review: number };
  due: number;
  onRename: () => void;
  onAddSubdeck: () => void;
  onDelete: () => void;
}

function DeckRow({ node, counts, due, onRename, onAddSubdeck, onDelete }: DeckRowProps) {
  const { t } = useTranslation();
  const { deck, depth } = node;

  return (
    <li
      className="flex animate-in items-center gap-1 rounded-xl border bg-card py-1 pr-1 duration-200 fade-in slide-in-from-bottom-1"
      style={{ paddingLeft: `${0.75 + depth * 1.25}rem` }}
    >
      <Link
        to="/decks/$deckId"
        params={{ deckId: deck.id }}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-2 pr-2 outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Layers className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1 truncate font-medium">{deck.name}</span>
        <QueueCountsView counts={counts} className="text-sm" />
      </Link>
      {due > 0 && (
        <Link
          to="/study/$deckId"
          params={{ deckId: deck.id }}
          aria-label={t("deck.studyNamed", { name: deck.name })}
          className={buttonVariants({ size: "icon", className: "size-10" })}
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
          <MoreHorizontal />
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
