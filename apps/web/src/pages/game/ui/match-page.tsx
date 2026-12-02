import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/utils";
import { shuffle } from "../lib/shuffle";
import { type GameItem, useGameItems } from "../model/use-game-items";
import { GameGate, GameLayout } from "./game-layout";
import { GameResult } from "./game-result";

const PAIRS_PER_ROUND = 6;
const ROUNDS = 3;
const MINIMUM_PAIRS = 3;
/** How long a wrong pair stays marked before the tiles can be tried again. */
const WRONG_MS = 450;

interface Tile {
  key: string;
  itemId: string;
  text: string;
}

function makeRounds(items: readonly GameItem[]): Tile[][] {
  const picked = shuffle(items).slice(0, PAIRS_PER_ROUND * ROUNDS);
  const rounds: Tile[][] = [];
  for (let start = 0; start < picked.length; start += PAIRS_PER_ROUND) {
    const pairs = picked.slice(start, start + PAIRS_PER_ROUND);
    // A last round of one or two pairs would be trivial: fold it into the previous one.
    if (pairs.length < MINIMUM_PAIRS && rounds.length > 0) {
      const last = rounds.pop() ?? [];
      rounds.push(shuffle([...last, ...tilesOf(pairs)]));
    } else rounds.push(shuffle(tilesOf(pairs)));
  }
  return rounds;
}

function tilesOf(pairs: readonly GameItem[]): Tile[] {
  return pairs.flatMap((item) => [
    { key: `${item.id}:q`, itemId: item.id, text: item.prompt },
    { key: `${item.id}:a`, itemId: item.id, text: item.answer },
  ]);
}

function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Tap a question and its answer to clear them; clear every round as fast as you can. */
export function MatchPage({ deckId }: { deckId: string }) {
  const { t } = useTranslation();
  const state = useGameItems(deckId);
  const [game, setGame] = useState(0);
  const rounds = useMemo(
    () => (state.status === "ready" && game >= 0 ? makeRounds(state.items) : []),
    [state, game],
  );
  const [round, setRound] = useState(0);
  const [cleared, setCleared] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Tile | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const startedAt = useRef(0);
  const [elapsed, setElapsed] = useState(0);
  const [finishedIn, setFinishedIn] = useState<number | null>(null);

  const ready = state.status === "ready" && state.items.length >= MINIMUM_PAIRS;
  const tiles = rounds[round] ?? [];
  const done = finishedIn !== null;

  // The clock starts with the first round and stops when the last pair is cleared.
  useEffect(() => {
    if (!ready || done) return;
    if (startedAt.current === 0) startedAt.current = Date.now();
    const id = window.setInterval(() => setElapsed(Date.now() - startedAt.current), 250);
    return () => window.clearInterval(id);
  }, [ready, done]);

  function pick(tile: Tile) {
    if (cleared.has(tile.key) || wrong.length > 0) return;
    if (!selected) {
      setSelected(tile);
      return;
    }
    if (selected.key === tile.key) {
      setSelected(null);
      return;
    }
    if (selected.itemId === tile.itemId) {
      navigator.vibrate?.(8);
      const next = new Set(cleared).add(selected.key).add(tile.key);
      setSelected(null);
      if (next.size < tiles.length) {
        setCleared(next);
      } else if (round + 1 < rounds.length) {
        setRound(round + 1);
        setCleared(new Set());
      } else {
        setCleared(next);
        setFinishedIn(Date.now() - startedAt.current);
      }
      return;
    }
    setMistakes((value) => value + 1);
    setWrong([selected.key, tile.key]);
    setSelected(null);
    window.setTimeout(() => setWrong([]), WRONG_MS);
  }

  function restart() {
    setGame((value) => value + 1);
    setRound(0);
    setCleared(new Set());
    setSelected(null);
    setWrong([]);
    setMistakes(0);
    startedAt.current = 0;
    setElapsed(0);
    setFinishedIn(null);
  }

  return (
    <GameLayout
      deckId={deckId}
      title={t("game.match")}
      progress={ready ? (done ? 1 : round / Math.max(1, rounds.length)) : null}
      aside={ready ? formatTime(finishedIn ?? elapsed) : null}
    >
      {!ready ? (
        <GameGate state={state} minimum={MINIMUM_PAIRS} deckId={deckId} />
      ) : done ? (
        <GameResult
          deckId={deckId}
          title={t("game.matchDone")}
          onRestart={restart}
          stats={[
            [t("game.time"), formatTime(finishedIn)],
            [t("game.mistakes"), String(mistakes)],
          ]}
        />
      ) : (
        <main className="flex flex-1 flex-col overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p className="py-2 text-center text-sm text-muted-foreground">{t("game.matchHint")}</p>
          <div className="mx-auto grid w-full max-w-xl flex-1 auto-rows-fr grid-cols-3 gap-2 sm:grid-cols-4">
            {tiles.map((tile) => {
              const isCleared = cleared.has(tile.key);
              return (
                <button
                  key={tile.key}
                  type="button"
                  disabled={isCleared}
                  aria-pressed={selected?.key === tile.key}
                  onClick={() => pick(tile)}
                  className={cn(
                    "flex min-h-20 items-center justify-center rounded-2xl border bg-card p-2 text-center text-sm font-medium break-words shadow-xs transition-[opacity,transform,background-color,border-color] duration-200 sm:text-base",
                    "enabled:hover:bg-muted/60 enabled:active:scale-95",
                    selected?.key === tile.key &&
                      "border-primary bg-primary/10 ring-2 ring-primary",
                    wrong.includes(tile.key) &&
                      "border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200",
                    isCleared && "scale-90 opacity-0",
                  )}
                >
                  <span className="line-clamp-4">{tile.text}</span>
                </button>
              );
            })}
          </div>
        </main>
      )}
    </GameLayout>
  );
}
