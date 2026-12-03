import { Link } from "@tanstack/react-router";
import { PartyPopper, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/shared/ui/button";

interface SessionDoneProps {
  deckId: string | null;
  totalCards: number;
  learningLater: number;
  nextDue: number | null;
  stats: { answered: number; correct: number; totalMs: number };
}

export function SessionDone({
  deckId,
  totalCards,
  learningLater,
  nextDue,
  stats,
}: SessionDoneProps) {
  const { t } = useTranslation();
  const minutes = Math.max(1, Math.round(stats.totalMs / 60_000));
  const accuracy = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : 0;
  const waitMinutes = nextDue ? Math.max(1, Math.ceil((nextDue - Date.now()) / 60_000)) : 0;

  let title: string;
  if (totalCards === 0) title = t("review.emptyDeck");
  else if (stats.answered > 0) title = t("review.doneTitle");
  else title = t("review.nothingDue");

  return (
    <main className="flex flex-1 items-center justify-center px-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="flex w-full max-w-sm animate-in flex-col items-center gap-5 text-center duration-500 ease-out fade-in-0 zoom-in-95">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <PartyPopper className="size-8" />
        </span>
        <h1 className="text-xl font-semibold">{title}</h1>

        {stats.answered > 0 && (
          <dl className="grid w-full grid-cols-3 gap-2">
            {[
              [t("review.statCards"), stats.answered],
              [t("review.statMinutes"), minutes],
              [t("review.statCorrect"), `${accuracy}%`],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border bg-card px-2 py-3">
                <dd className="text-xl font-semibold tabular-nums">{value}</dd>
                <dt className="text-xs text-muted-foreground">{label}</dt>
              </div>
            ))}
          </dl>
        )}

        {learningLater > 0 && (
          <p className="text-sm text-muted-foreground">
            {t("review.learningLater", { count: learningLater, minutes: waitMinutes })}
          </p>
        )}

        <div className="flex w-full flex-col gap-2">
          {totalCards === 0 && deckId && (
            <Link
              to="/decks/$deckId/add"
              params={{ deckId }}
              className={buttonVariants({ variant: "cta", className: "h-12 text-base" })}
            >
              <Plus />
              {t("deck.addCard")}
            </Link>
          )}
          {deckId ? (
            <Link
              to="/decks/$deckId"
              params={{ deckId }}
              className={buttonVariants({
                variant: totalCards === 0 ? "outline" : "cta",
                className: "h-12 rounded-full text-base",
              })}
            >
              {t("review.backToDeck")}
            </Link>
          ) : (
            <Link
              to="/"
              className={buttonVariants({ variant: "cta", className: "h-12 text-base" })}
            >
              {t("review.backHome")}
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
