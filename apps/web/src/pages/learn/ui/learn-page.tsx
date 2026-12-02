import { queueCounts, studyDayStart } from "@flashcard/srs";
import { Link } from "@tanstack/react-router";
import { ChartColumn, Check, ChevronRight, Dumbbell, Flame, Plus } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  cardTotals,
  estimateMinutes,
  studyQueueFor,
  useStreak,
  useStudyData,
} from "@/entities/card";
import { subtreeIds, useDecks } from "@/entities/deck";
import { useDeckConfig } from "@/entities/deck-config";
import { ScopePicker, useStudyScope } from "@/features/study/select-scope";
import { useNow } from "@/shared/lib/use-now";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";
import { PageContent } from "@/shared/ui/page-content";
import { ProgressRing } from "@/shared/ui/progress-ring";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";
import { Welcome } from "./welcome";

const CustomStudyDialog = lazy(async () => ({
  default: (await import("@/features/study/custom-study")).CustomStudyDialog,
}));

/** The home screen: today's progress and one big button to start studying. */
export function LearnPage() {
  const { t } = useTranslation();
  const decks = useDecks();
  const config = useDeckConfig();
  const now = useNow(30_000);
  const dayStart = studyDayStart(now);
  const data = useStudyData(dayStart);
  const streak = useStreak(dayStart);
  const scope = useStudyScope();
  const [customOpen, setCustomOpen] = useState(false);

  if (!decks || !data) return <TopBar />;
  if (decks.length === 0) return <Welcome />;

  // A remembered deck that has since been deleted falls back to all decks.
  const scopeDeck = scope ? decks.find((deck) => deck.id === scope) : undefined;
  const deckIds = scopeDeck ? subtreeIds(decks, scopeDeck.id) : decks.map((deck) => deck.id);
  const dueFor = (ids: string[]) => {
    const c = queueCounts(studyQueueFor(ids, data, config, now));
    return c.new + c.learning + c.review;
  };
  const due = dueFor(deckIds);
  const totals = cardTotals(data, deckIds);
  const dueByScope = new Map<string, number>([
    ["all", scopeDeck ? dueFor(decks.map((deck) => deck.id)) : due],
    ...decks.map(
      (deck) =>
        [deck.id, deck.id === scopeDeck?.id ? due : dueFor(subtreeIds(decks, deck.id))] as const,
    ),
  ]);
  const done = totals.reviewedToday;
  const progress = done + due === 0 ? 1 : done / (done + due);
  // New cards go to the chosen deck, or to the first deck when studying everything.
  const addTarget = scopeDeck?.id ?? decks[0]?.id;

  return (
    <>
      <TopBar
        start={
          <span
            title={t("learn.streak", { count: streak })}
            className={cn(
              "ml-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold tabular-nums",
              streak > 0
                ? "bg-orange-500/10 text-orange-600 dark:text-orange-400"
                : "text-muted-foreground",
            )}
          >
            <Flame className={cn("size-4", streak > 0 && "fill-current")} />
            {streak}
            <span className="sr-only">{t("learn.streak", { count: streak })}</span>
          </span>
        }
        title={
          <ScopePicker
            value={scopeDeck?.id ?? null}
            label={scopeDeck?.name ?? t("learn.allDecks")}
            due={dueByScope}
          />
        }
        end={
          <>
            <Link
              to="/stats"
              aria-label={t("stats.title")}
              title={t("stats.title")}
              className={topBarIconClass}
            >
              <ChartColumn />
            </Link>
            {addTarget && (
              <Link
                to="/decks/$deckId/add"
                params={{ deckId: addTarget }}
                aria-label={t("learn.addCard")}
                className={topBarIconClass}
              >
                <Plus />
              </Link>
            )}
          </>
        }
      />

      <PageContent className="flex flex-col items-center gap-6 pt-8">
        <ProgressRing
          value={progress}
          label={t("learn.progressLabel", { done, total: done + due })}
        >
          {due > 0 ? (
            <div>
              <div className="text-5xl font-bold tracking-tight tabular-nums">{due}</div>
              <div className="text-sm font-medium text-muted-foreground">
                {t("learn.leftToday")}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-7" strokeWidth={3} />
              </span>
              <span className="text-sm font-medium text-muted-foreground">
                {t("learn.allDone")}
              </span>
            </div>
          )}
        </ProgressRing>

        <dl className="grid w-full grid-cols-3 divide-x rounded-2xl border bg-card py-3 shadow-xs">
          {[
            { label: t("learn.toLearn"), value: due, tone: "text-sky-600 dark:text-sky-400" },
            {
              label: t("learn.reviewedToday"),
              value: done,
              tone: "text-emerald-600 dark:text-emerald-400",
            },
            {
              label: t("learn.learned"),
              value: totals.learned,
              tone: "text-orange-600 dark:text-orange-400",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col-reverse items-center gap-0.5 px-2 text-center"
            >
              <dd className={cn("text-2xl font-bold tabular-nums", stat.tone)}>{stat.value}</dd>
              <dt className={cn("text-[0.7rem] font-semibold tracking-wide uppercase", stat.tone)}>
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>

        {due > 0 ? (
          <Link
            to={scopeDeck ? "/study/$deckId" : "/study"}
            params={scopeDeck ? { deckId: scopeDeck.id } : {}}
            className={buttonVariants({
              variant: "cta",
              className: "h-14 w-full flex-col gap-0 text-base",
            })}
          >
            <span className="font-bold tracking-wide uppercase">{t("learn.start")}</span>
            <span className="text-xs font-medium opacity-85">
              {t("today.estimate", { count: estimateMinutes(due, data) })}
            </span>
          </Link>
        ) : (
          <div className="grid w-full gap-3 rounded-2xl border border-dashed p-5 text-center">
            <p className="text-sm text-muted-foreground">{t("learn.allDoneText")}</p>
            {addTarget && (
              <Link
                to="/decks/$deckId/add"
                params={{ deckId: addTarget }}
                className={buttonVariants({
                  variant: "outline",
                  className: "mx-auto h-11 rounded-full px-5",
                })}
              >
                <Plus />
                {t("learn.addCard")}
              </Link>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setCustomOpen(true)}
          className={buttonVariants({
            variant: "ghost",
            className: "-mt-2 h-11 rounded-full text-muted-foreground",
          })}
        >
          <Dumbbell />
          {t("customStudy.title")}
        </button>

        <Link
          to="/decks"
          className="flex w-full items-center gap-3 rounded-2xl border bg-card px-4 py-3.5 shadow-xs outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring"
        >
          <span className="flex-1 font-medium">{t("learn.myDecks")}</span>
          <span className="text-sm text-muted-foreground tabular-nums">
            {t("deck.cardCount", { count: totals.total })}
          </span>
          <ChevronRight className="size-4.5 text-muted-foreground" />
        </Link>
      </PageContent>
      <Suspense>
        {customOpen && (
          <CustomStudyDialog deckId={scopeDeck?.id ?? null} open onOpenChange={setCustomOpen} />
        )}
      </Suspense>
    </>
  );
}
