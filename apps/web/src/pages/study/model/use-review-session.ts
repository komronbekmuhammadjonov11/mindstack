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
import { loadStudyData, type QueueKind, studyQueueFor } from "@/entities/card";
import { listDecks, subtreeIds } from "@/entities/deck";
import { getDeckConfig } from "@/entities/deck-config";
import { getNote } from "@/entities/note";
import { getNoteType, renderCard } from "@/entities/note-type";
import { type AnsweredCard, answerCard, undoAnswer } from "@/features/review-card";

/** Longer pauses are not thinking time; capping keeps statistics meaningful. */
const MAX_ANSWER_MS = 60_000;

export interface CurrentCard {
  card: Card;
  front: string;
  back: string;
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
  const [answers, setAnswers] = useState<AnsweredCard[]>([]);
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
      const noteType = note && getNoteType(note.noteTypeId);
      const { front, back } =
        note && noteType
          ? renderCard(noteType, note.fields, card.templateIndex)
          : { front: "", back: "" };
      setState({
        status: "card",
        current: {
          card,
          front,
          back,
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

  async function answer(rating: Rating) {
    if (state.status !== "card" || busy.current) return;
    busy.current = true;
    try {
      const { card, scheduler, shownAt } = state.current;
      const now = Date.now();
      const answered = await answerCard(card, rating, {
        scheduler,
        now,
        durationMs: Math.min(now - shownAt, MAX_ANSWER_MS),
      });
      setAnswers((list) => [...list, answered]);
      await load();
    } finally {
      busy.current = false;
    }
  }

  async function undo() {
    const last = answers.at(-1);
    if (!last || busy.current) return;
    busy.current = true;
    try {
      await undoAnswer(last);
      setAnswers((list) => list.slice(0, -1));
      await load(last.previous.id);
    } finally {
      busy.current = false;
    }
  }

  const stats = {
    answered: answers.length,
    correct: answers.filter((a) => a.rating !== Rating.Again).length,
    totalMs: answers.reduce((sum, a) => sum + a.durationMs, 0),
  };

  return { state, answer, undo, canUndo: answers.length > 0, stats };
}
