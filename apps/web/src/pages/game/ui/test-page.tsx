import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { shuffle } from "../lib/shuffle";
import { type GameItem, useGameItems } from "../model/use-game-items";
import { GameGate, GameLayout } from "./game-layout";
import { GameResult } from "./game-result";

const QUESTIONS = 20;
const OPTIONS = 4;
/** A right answer moves on by itself after this pause; a wrong one waits for the learner. */
const NEXT_DELAY_MS = 700;

interface Question {
  item: GameItem;
  options: string[];
}

function makeQuestions(items: readonly GameItem[]): Question[] {
  return shuffle(items)
    .slice(0, QUESTIONS)
    .map((item) => {
      const wrong = shuffle(items.filter((other) => other.id !== item.id))
        .slice(0, OPTIONS - 1)
        .map((other) => other.answer);
      return { item, options: shuffle([item.answer, ...wrong]) };
    });
}

/**
 * Multiple choice: each card's question with its answer and three answers from other cards.
 * Only for practice: the review schedule does not change.
 */
export function TestPage({ deckId }: { deckId: string }) {
  const { t } = useTranslation();
  const state = useGameItems(deckId);
  const [round, setRound] = useState(0);
  const questions = useMemo(
    () => (state.status === "ready" && round >= 0 ? makeQuestions(state.items) : []),
    [state, round],
  );
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  const question = questions[index];
  const done = questions.length > 0 && index >= questions.length;

  function next() {
    window.clearTimeout(timer.current);
    setChosen(null);
    setIndex((value) => value + 1);
  }

  function choose(option: number) {
    if (!question || chosen !== null) return;
    setChosen(option);
    if (question.options[option] === question.item.answer) {
      setCorrect((value) => value + 1);
      navigator.vibrate?.(8);
      timer.current = window.setTimeout(next, NEXT_DELAY_MS);
    }
  }

  function restart() {
    setRound((value) => value + 1);
    setIndex(0);
    setChosen(null);
    setCorrect(0);
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const option = Number(event.key) - 1;
      if (chosen === null && option >= 0 && option < OPTIONS) choose(option);
      else if (chosen !== null && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        next();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const gate = <GameGate state={state} minimum={OPTIONS} deckId={deckId} />;
  const ready = state.status === "ready" && state.items.length >= OPTIONS;

  return (
    <GameLayout
      deckId={deckId}
      title={t("game.test")}
      progress={ready ? Math.min(1, index / Math.max(1, questions.length)) : null}
      aside={ready && !done ? `${Math.min(index + 1, questions.length)}/${questions.length}` : null}
    >
      {!ready ? (
        gate
      ) : done ? (
        <GameResult
          deckId={deckId}
          title={t("game.testDone")}
          onRestart={restart}
          stats={[
            [t("game.correct"), `${correct}/${questions.length}`],
            [t("review.statCorrect"), `${Math.round((correct / questions.length) * 100)}%`],
          ]}
        />
      ) : question ? (
        <>
          <main className="flex flex-1 overflow-y-auto px-5">
            <div className="m-auto w-full max-w-xl py-6">
              <div className="flex min-h-48 items-center justify-center rounded-3xl border bg-card p-6 shadow-lg shadow-black/5">
                <p className="text-center text-3xl font-semibold whitespace-pre-wrap text-balance break-words">
                  {question.item.prompt}
                </p>
              </div>
            </div>
          </main>
          <footer className="px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="mx-auto grid max-w-xl gap-2">
              {question.options.map((option, position) => {
                const isAnswer = option === question.item.answer;
                return (
                  <button
                    // Options are unique within a question, so the text is a stable key.
                    key={option}
                    type="button"
                    disabled={chosen !== null}
                    onClick={() => choose(position)}
                    aria-keyshortcuts={String(position + 1)}
                    className={cn(
                      "flex min-h-14 items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-left text-base font-medium transition-colors enabled:hover:bg-muted/60 disabled:cursor-default",
                      chosen !== null &&
                        isAnswer &&
                        "border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200",
                      chosen === position &&
                        !isAnswer &&
                        "border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200",
                    )}
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
                      {position + 1}
                    </span>
                    <span className="min-w-0 break-words whitespace-pre-wrap">{option}</span>
                  </button>
                );
              })}
              {chosen !== null && question.options[chosen] !== question.item.answer && (
                <Button variant="cta" className="mt-1 h-12 text-base" onClick={next}>
                  {t("game.next")}
                </Button>
              )}
            </div>
          </footer>
        </>
      ) : null}
    </GameLayout>
  );
}
