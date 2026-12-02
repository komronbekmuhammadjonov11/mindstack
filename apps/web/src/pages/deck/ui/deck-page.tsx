import { queueCounts, studyDayStart } from "@flashcard/srs";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  Download,
  Dumbbell,
  ListChecks,
  MoreVertical,
  Pencil,
  Plus,
  Puzzle,
  Settings2,
  Share2,
  Trash2,
  Upload,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  cardTotals,
  estimateMinutes,
  QueueCountsView,
  studyQueueFor,
  useStudyData,
} from "@/entities/card";
import {
  ancestors,
  DeckAvatar,
  flattenDeckTree,
  subtreeIds,
  useDeck,
  useDecks,
} from "@/entities/deck";
import { useDeckConfig } from "@/entities/deck-config";
import { useDeleteDeck } from "@/features/deck/delete";
import { saveFile } from "@/shared/lib/save-file";
import { useNow } from "@/shared/lib/use-now";
import { buttonVariants } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { NotFound } from "@/shared/ui/not-found";
import { PageContent } from "@/shared/ui/page-content";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";
import { useDeckNotes } from "../model/use-deck-notes";
import { NoteList } from "./note-list";

const RenameDeckDialog = lazy(async () => ({
  default: (await import("@/features/deck/rename")).RenameDeckDialog,
}));
const CustomStudyDialog = lazy(async () => ({
  default: (await import("@/features/study/custom-study")).CustomStudyDialog,
}));
const DeckOptionsDialog = lazy(async () => ({
  default: (await import("@/features/deck/options")).DeckOptionsDialog,
}));
const ShareDeckDialog = lazy(async () => ({
  default: (await import("@/features/deck/share")).ShareDeckDialog,
}));
const CreateDeckDialog = lazy(async () => ({
  default: (await import("@/features/deck/create")).CreateDeckDialog,
}));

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
  const [dialog, setDialog] = useState<
    "rename" | "subdeck" | "custom" | "options" | "share" | null
  >(null);

  if (deck === undefined || !decks || !data) return <TopBar />;
  if (deck === null) return <NotFound title={t("deck.notFound")} />;

  async function exportToAnki() {
    if (!deck) return;
    const toastId = toast.loading(t("ankiExport.working"));
    try {
      // Loaded on demand: the export pulls in SQLite (sql.js) and zip code.
      const { exportDeckToAnki } = await import("@/features/deck/export-anki");
      saveFile(await exportDeckToAnki(deckId), `${deck.name}.apkg`);
      toast.success(t("ankiExport.done"), { id: toastId });
    } catch {
      toast.error(t("ankiExport.failed"), { id: toastId });
    }
  }

  const ids = subtreeIds(decks, deckId);
  const counts = queueCounts(studyQueueFor(ids, data, config, now));
  const due = counts.new + counts.learning + counts.review;
  const totals = cardTotals(data, ids);
  const parent = ancestors(decks, deckId).at(-1);
  const children = flattenDeckTree(decks).filter((node) => node.deck.parentId === deckId);

  return (
    <>
      <TopBar
        start={
          <Link
            to={parent ? "/decks/$deckId" : "/decks"}
            params={parent ? { deckId: parent.id } : {}}
            aria-label={parent?.name ?? t("decks.title")}
            className={topBarIconClass}
          >
            <ArrowLeft />
          </Link>
        }
        title={deck.name}
        end={
          <>
            <Link
              to="/decks/$deckId/import"
              params={{ deckId }}
              aria-label={t("deck.import")}
              title={t("deck.import")}
              className={topBarIconClass}
            >
              <Upload />
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger aria-label={t("deck.more")} className={topBarIconClass}>
                <MoreVertical />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-48">
                <DropdownMenuItem onClick={() => setDialog("rename")}>
                  <Pencil />
                  {t("deck.rename")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDialog("subdeck")}>
                  <Plus />
                  {t("deck.addSubdeck")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDialog("options")}>
                  <Settings2 />
                  {t("deckOptions.title")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setDialog("share")}>
                  <Share2 />
                  {t("share.title")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void exportToAnki()}>
                  <Download />
                  {t("ankiExport.action")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={async () => {
                    await deleteDeck(deck);
                    void navigate({ to: "/decks" });
                  }}
                >
                  <Trash2 />
                  {t("deck.delete")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      <PageContent className="grid gap-5">
        <section className="grid gap-4 rounded-3xl border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-4">
            <DeckAvatar name={deck.name} className="size-14 rounded-2xl text-2xl" />
            <div className="grid min-w-0 flex-1 gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm text-muted-foreground">
                  {t("deck.cardCount", { count: totals.total })}
                </span>
                <span className="text-sm font-medium text-muted-foreground tabular-nums">
                  {t("deck.learnedShare", { learned: totals.learned, total: totals.total })}
                </span>
              </div>
              <ProgressBar
                value={totals.total ? totals.learned / totals.total : 0}
                className="h-2"
              />
            </div>
          </div>

          {due > 0 ? (
            <Link
              to="/study/$deckId"
              params={{ deckId }}
              className={buttonVariants({
                variant: "cta",
                className: "h-14 w-full justify-between px-6 text-base",
              })}
            >
              <span className="grid text-left">
                <span className="font-bold tracking-wide uppercase">{t("learn.start")}</span>
                <span className="text-xs font-medium opacity-85">
                  {t("today.estimate", { count: estimateMinutes(due, data) })}
                </span>
              </span>
              <QueueCountsView
                counts={counts}
                className="rounded-full bg-background/90 px-3 py-1 text-sm"
              />
            </Link>
          ) : (
            <p className="flex items-center justify-center gap-2 rounded-2xl bg-muted/60 py-3.5 text-sm font-medium text-muted-foreground">
              <Check className="size-4" />
              {t("deck.nothingDue")}
            </p>
          )}

          <Link
            to="/decks/$deckId/add"
            params={{ deckId }}
            className={buttonVariants({
              variant: "outline",
              className: "h-12 rounded-full text-base",
            })}
          >
            <Plus />
            {t("deck.addCard")}
          </Link>
          <button
            type="button"
            onClick={() => setDialog("custom")}
            className={buttonVariants({
              variant: "ghost",
              className: "h-11 rounded-full text-muted-foreground",
            })}
          >
            <Dumbbell />
            {t("customStudy.title")}
          </button>
          <div className="-mt-2 grid grid-cols-2 gap-2">
            <Link
              to="/test/$deckId"
              params={{ deckId }}
              className={buttonVariants({
                variant: "ghost",
                className: "h-11 rounded-full text-muted-foreground",
              })}
            >
              <ListChecks />
              {t("game.test")}
            </Link>
            <Link
              to="/match/$deckId"
              params={{ deckId }}
              className={buttonVariants({
                variant: "ghost",
                className: "h-11 rounded-full text-muted-foreground",
              })}
            >
              <Puzzle />
              {t("game.match")}
            </Link>
          </div>
        </section>

        {children.length > 0 && (
          <section className="grid gap-2">
            <h2 className="px-1 text-sm font-semibold text-muted-foreground uppercase">
              {t("deck.subdecks")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {children.map(({ deck: child }) => (
                <Link
                  key={child.id}
                  to="/decks/$deckId"
                  params={{ deckId: child.id }}
                  className="inline-flex items-center gap-2 rounded-full border bg-card py-1 pr-4 pl-1 text-sm font-medium shadow-xs transition-colors hover:bg-muted/50"
                >
                  <DeckAvatar name={child.name} className="size-7 rounded-full text-xs" />
                  {child.name}
                </Link>
              ))}
            </div>
          </section>
        )}

        {notes && <NoteList notes={notes} />}
      </PageContent>

      <Suspense>
        {dialog === "rename" && (
          <RenameDeckDialog deck={deck} open onOpenChange={() => setDialog(null)} />
        )}
        {dialog === "subdeck" && (
          <CreateDeckDialog open parentId={deckId} onOpenChange={() => setDialog(null)} />
        )}
        {dialog === "share" && (
          <ShareDeckDialog deck={deck} open onOpenChange={() => setDialog(null)} />
        )}
        {dialog === "options" && (
          <DeckOptionsDialog deck={deck} open onOpenChange={() => setDialog(null)} />
        )}
        {dialog === "custom" && (
          <CustomStudyDialog deckId={deckId} open onOpenChange={() => setDialog(null)} />
        )}
      </Suspense>
    </>
  );
}
