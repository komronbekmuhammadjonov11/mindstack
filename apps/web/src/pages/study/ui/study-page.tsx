import { Link } from "@tanstack/react-router";
import { EyeOff, MoreVertical, Pause, Pencil, Undo2, X } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { StudyMode } from "@/entities/card";
import { useDeck } from "@/entities/deck";
import { pauseSync } from "@/shared/sync";
import { Button, buttonVariants } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { NotFound } from "@/shared/ui/not-found";
import { ProgressBar } from "@/shared/ui/progress-bar";
import { useReviewSession } from "../model/use-review-session";
import { ReviewCard } from "./review-card";
import { SessionDone } from "./session-done";

/**
 * Full-screen study session for a deck, or all decks when `deckId` is null. It sits outside
 * the app shell so nothing distracts from the card.
 */
export function StudyPage({
  deckId,
  mode = "normal",
}: {
  deckId: string | null;
  mode?: StudyMode;
}) {
  const { t } = useTranslation();
  const deck = useDeck(deckId ?? "");
  const { state, answer, bury, suspend, undo, canUndo, stats } = useReviewSession(deckId, mode);

  // No background sync mid-session, so undo never races an upload; it catches up afterwards.
  useEffect(() => pauseSync(), []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        void undo();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (state.status === "missing") return <NotFound title={t("deck.notFound")} />;

  const remaining =
    state.status === "card"
      ? state.current.counts.new + state.current.counts.learning + state.current.counts.review
      : 0;
  const progress =
    state.status === "done" ? 1 : stats.answered / Math.max(1, stats.answered + remaining);
  const closeLink = deckId
    ? ({ to: "/decks/$deckId", params: { deckId } } as const)
    : ({ to: "/", params: {} } as const);

  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="mx-auto flex w-full max-w-2xl items-center gap-3 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-1">
        <Link
          {...closeLink}
          aria-label={t("review.close")}
          className={buttonVariants({ variant: "ghost", size: "icon", className: "size-11" })}
        >
          <X className="size-5" />
        </Link>
        <div className="grid min-w-0 flex-1 gap-1">
          <ProgressBar value={progress} label={t("review.progress")} className="h-2.5" />
          <p className="truncate text-center text-xs font-medium text-muted-foreground">
            {[deck?.name, mode !== "normal" && t(`customStudy.${mode}.title`)]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {state.status === "card" && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t("deck.more")}
              className={buttonVariants({ variant: "ghost", size: "icon", className: "size-11" })}
            >
              <MoreVertical className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuItem
                render={<Link to="/notes/$noteId" params={{ noteId: state.current.card.noteId }} />}
              >
                <Pencil />
                {t("review.edit")}
              </DropdownMenuItem>
              {mode !== "practice" && (
                <>
                  <DropdownMenuItem
                    onClick={async () => {
                      if (await bury()) toast(t("review.buried"));
                    }}
                  >
                    <EyeOff />
                    {t("review.bury")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={async () => {
                      if (await suspend()) toast(t("review.suspended"));
                    }}
                  >
                    <Pause />
                    {t("review.suspend")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          disabled={!canUndo}
          onClick={() => void undo()}
          aria-label={t("review.undo")}
          aria-keyshortcuts="Control+Z"
          title={`${t("review.undo")} (Ctrl+Z)`}
        >
          <Undo2 className="size-5" />
        </Button>
      </header>

      {state.status === "card" && (
        <ReviewCard
          key={state.current.card.id + state.current.shownAt}
          current={state.current}
          practice={mode === "practice"}
          onRate={async (rating) => {
            const done = await answer(rating);
            if (done?.leech) toast(t("review.leech"), { duration: 8000 });
          }}
        />
      )}
      {state.status === "done" && (
        <SessionDone
          deckId={deckId}
          totalCards={state.totalCards}
          learningLater={state.learningLater}
          nextDue={state.nextDue}
          stats={stats}
        />
      )}
    </div>
  );
}
