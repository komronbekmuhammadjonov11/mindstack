import { type Card, CardState, type Deck, Rating } from "@flashcard/shared";
import {
  createScheduler,
  nextCard,
  type QueueCounts,
  queueCounts,
  type Scheduler,
  studyDayStart,
} from "@flashcard/srs";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  type CardSides,
  cardSides,
  customPool,
  loadStudyData,
  type QueueKind,
  type StudyMode,
  studyQueueFor,
} from "@/entities/card";
import { listDecks, subtreeIds } from "@/entities/deck";
import { getDeckConfig } from "@/entities/deck-config";
import { getNote } from "@/entities/note";
import {
  answerCard,
  buryCard,
  type SessionChange,
  suspendCard,
  undoChange,
} from "@/features/study/review";

/** Longer pauses are not thinking time; capping keeps statistics meaningful. */
const MAX_ANSWER_MS = 60_000;

export interface CurrentCard {
  card: Card;
  /** The card's own deck, for its study options (languages, typing the answer). */
  deck: Deck | undefined;
  sides: CardSides;
  kind: QueueKind;
  counts: QueueCounts;
  scheduler: Scheduler;
  shownAt: number;
}

export type SessionState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "card"; current: CurrentCard }
  | { status: "done"; totalCards: number; learningLater: number; nextDue: number | null };

function kindOf(state: CardState): QueueKind {
  if (state === CardState.New) return "new";
  if (state === CardState.Review) return "review";
  return "learning";
}

function countsOf(cards: readonly Card[]): QueueCounts {
  const counts = { new: 0, learning: 0, review: 0 };
  for (const card of cards) counts[kindOf(card.state)]++;
  return counts;
}

/**
 * Runs a study session for a deck and its sub-decks, or all decks when `deckId` is null.
 *
 * Normal mode rebuilds the queue from the database after every answer, so limits, sibling
 * burying and learning steps always reflect the latest state. Custom modes go through a list
 * of cards fixed at the start. Practice mode never changes scheduling: answers only decide
 * whether a card comes round once more.
 */
export function useReviewSession(deckId: string | null, mode: StudyMode = "normal") {
  const [state, setState] = useState<SessionState>({ status: "loading" });
  const [changes, setChanges] = useState<SessionChange[]>([]);
  const busy = useRef(false);
  const pool = useRef<string[] | null>(null);
  const finished = useRef(new Set<string>());
  const practiceIndex = useRef(0);
  /** For each practice answer, whether it put the card back at the end of the round. */
  const requeues = useRef<boolean[]>([]);

  const load = useCallback(
    async (preferCardId?: string) => {
      const now = Date.now();
      // The config first: it sets the day-start hour that studyDayStart uses.
      const config = await getDeckConfig();
      const [decks, data] = await Promise.all([listDecks(), loadStudyData(studyDayStart(now))]);
      if (deckId && !decks.some((deck) => deck.id === deckId)) {
        setState({ status: "missing" });
        return;
      }
      const deckIds = deckId ? subtreeIds(decks, deckId) : decks.map((deck) => deck.id);
      const inDecks = new Set(deckIds);
      const cards = data.cards.filter((card) => inDecks.has(card.deckId));

      let card: Card | undefined;
      let counts: QueueCounts;
      let learningLater = 0;
      let nextDue: number | null = null;
      if (mode === "normal") {
        const queue = studyQueueFor(deckIds, data, config, now);
        card =
          (preferCardId && data.cards.find((c) => c.id === preferCardId)) || nextCard(queue, now);
        counts = queueCounts(queue);
        learningLater = queue.learningLater.length;
        nextDue = queue.learningLater[0]?.due ?? null;
      } else {
        const ids = new Set(cards.map((c) => c.id));
        const todayLogs = data.todayLogs.filter((log) => ids.has(log.cardId));
        pool.current ??= customPool(mode, cards, todayLogs, now);
        const byId = new Map(cards.map((c) => [c.id, c]));
        let remaining: Card[];
        if (mode === "practice") {
          remaining = pool.current.slice(practiceIndex.current).flatMap((id) => byId.get(id) ?? []);
        } else {
          remaining = pool.current.flatMap((id) => {
            const c = byId.get(id);
            const available =
              c && !finished.current.has(id) && !c.suspended && (c.buriedUntil ?? 0) <= now;
            return available ? [c] : [];
          });
        }
        card = (preferCardId && byId.get(preferCardId)) || remaining[0];
        counts = countsOf(remaining);
      }

      if (!card) {
        setState({ status: "done", totalCards: cards.length, learningLater, nextDue });
        return;
      }
      const note = await getNote(card.noteId);
      setState({
        status: "card",
        current: {
          card,
          deck: decks.find((d) => d.id === card.deckId),
          sides: cardSides(note?.fields ?? {}, card.templateIndex),
          kind: kindOf(card.state),
          counts,
          scheduler: createScheduler(config),
          shownAt: Date.now(),
        },
      });
    },
    [deckId, mode],
  );

  useEffect(() => {
    void load();
  }, [load]);

  /** Runs one change to the current card, records it for undo, and moves to the next card. */
  async function change(
    apply: (current: CurrentCard) => Promise<SessionChange>,
  ): Promise<SessionChange | null> {
    if (state.status !== "card" || busy.current) return null;
    busy.current = true;
    try {
      const done = await apply(state.current);
      finished.current.add(done.previous.id);
      setChanges((list) => [...list, done]);
      await load();
      return done;
    } finally {
      busy.current = false;
    }
  }

  function answer(rating: Rating) {
    if (mode === "practice") {
      return change(async ({ card, shownAt }) => {
        // Practice leaves the schedule alone; a miss just brings the card round once more.
        const again =
          rating === Rating.Again && pool.current?.indexOf(card.id) === practiceIndex.current;
        if (again) pool.current?.push(card.id);
        requeues.current.push(again);
        practiceIndex.current++;
        return {
          previous: card,
          rating,
          durationMs: Math.min(Date.now() - shownAt, MAX_ANSWER_MS),
        };
      });
    }
    return change(({ card, scheduler, shownAt }) => {
      const now = Date.now();
      return answerCard(card, rating, {
        scheduler,
        now,
        durationMs: Math.min(now - shownAt, MAX_ANSWER_MS),
      });
    });
  }

  const bury = () => change(({ card }) => buryCard(card));
  const suspend = () => change(({ card }) => suspendCard(card));

  async function undo() {
    const last = changes.at(-1);
    if (!last || busy.current) return;
    busy.current = true;
    try {
      if (mode === "practice" && last.logId === undefined && last.rating !== undefined) {
        practiceIndex.current--;
        if (requeues.current.pop()) pool.current?.pop();
      } else {
        await undoChange(last);
      }
      finished.current.delete(last.previous.id);
      setChanges((list) => list.slice(0, -1));
      await load(last.previous.id);
    } finally {
      busy.current = false;
    }
  }

  const answers = changes.filter((item) => item.rating !== undefined);
  const stats = {
    answered: answers.length,
    correct: answers.filter((item) => item.rating !== Rating.Again).length,
    totalMs: answers.reduce((sum, item) => sum + (item.durationMs ?? 0), 0),
  };

  return { state, answer, bury, suspend, undo, canUndo: changes.length > 0, stats };
}
