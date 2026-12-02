import { Link } from "@tanstack/react-router";
import { Undo2, X } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useDeck } from "@/entities/deck";
import { Button, buttonVariants } from "@/shared/ui/button";
import { NotFound } from "@/shared/ui/not-found";
import { useReviewSession } from "../model/use-review-session";
import { ReviewCard } from "./review-card";
import { SessionDone } from "./session-done";

/** Full-screen study session, outside the app shell so nothing distracts from the card. */
export function StudyPage({ deckId }: { deckId: string }) {
  const { t } = useTranslation();
  const deck = useDeck(deckId);
  const { state, answer, undo, canUndo, stats } = useReviewSession(deckId);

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

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-1">
        <Link
          to="/decks/$deckId"
          params={{ deckId }}
          aria-label={t("review.close")}
          className={buttonVariants({ variant: "ghost", size: "icon", className: "size-11" })}
        >
          <X className="size-5" />
        </Link>
        <p className="min-w-0 flex-1 truncate text-center text-sm font-medium text-muted-foreground">
          {deck?.name}
        </p>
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
          onRate={(r) => void answer(r)}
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
