import { type Card, CardState, Rating } from "@flashcard/shared";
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
  loadStudyData,
  type QueueKind,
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

/**
 * Runs a study session for a deck and its sub-decks, or for all decks when `deckId` is null. After every answer the queue is rebuilt
 * from the database, so limits, sibling burying and learning steps always reflect the latest
 * state rather than a list prepared when the session started.
 */
export function useReviewSession(deckId: string | null) {
  const [state, setState] = useState<SessionState>({ status: "loading" });
  const [changes, setChanges] = useState<SessionChange[]>([]);
  const busy = useRef(false);

  const load = useCallback(
    async (preferCardId?: string) => {
      const now = Date.now();
      const [decks, config, data] = await Promise.all([
        listDecks(),
        getDeckConfig(),
        loadStudyData(studyDayStart(now)),
      ]);
      if (deckId && !decks.some((deck) => deck.id === deckId)) {
        setState({ status: "missing" });
        return;
      }
      const deckIds = deckId ? subtreeIds(decks, deckId) : decks.map((deck) => deck.id);
      const queue = studyQueueFor(deckIds, data, config, now);
      const card =
        (preferCardId && data.cards.find((c) => c.id === preferCardId)) || nextCard(queue, now);
      if (!card) {
        const inDecks = new Set(deckIds);
        setState({
          status: "done",
          totalCards: data.cards.filter((c) => inDecks.has(c.deckId)).length,
          learningLater: queue.learningLater.length,
          nextDue: queue.learningLater[0]?.due ?? null,
        });
        return;
      }
      const note = await getNote(card.noteId);
      setState({
        status: "card",
        current: {
          card,
          sides: cardSides(note?.fields ?? {}, card.templateIndex),
          kind: kindOf(card.state),
          counts: queueCounts(queue),
          scheduler: createScheduler(config),
          shownAt: Date.now(),
        },
      });
    },
    [deckId],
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
      setChanges((list) => [...list, done]);
      await load();
      return done;
    } finally {
      busy.current = false;
    }
  }

  function answer(rating: Rating) {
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
      await undoChange(last);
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
