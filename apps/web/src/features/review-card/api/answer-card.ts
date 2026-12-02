import { type Card, newId, type Rating, type ReviewLog } from "@flashcard/shared";
import type { Scheduler } from "@flashcard/srs";
import { db } from "@/shared/db";

/** Everything needed to take an answer back. */
export interface AnsweredCard {
  previous: Card;
  logId: string;
  rating: Rating;
  durationMs: number;
}

/** Schedules the card and records the review in one transaction. */
export async function answerCard(
  card: Card,
  rating: Rating,
  options: { scheduler: Scheduler; now: number; durationMs: number },
): Promise<AnsweredCard> {
  const { scheduler, now, durationMs } = options;
  const { next, before } = scheduler.review(card, rating, now);
  const log: ReviewLog = {
    id: newId(),
    cardId: card.id,
    rating,
    reviewedAt: now,
    durationMs,
    stateBefore: before.state,
    stabilityBefore: before.stability,
    difficultyBefore: before.difficulty,
    scheduledDaysBefore: before.scheduledDays,
  };
  await db.transaction("rw", db.cards, db.reviewLogs, async () => {
    await db.cards.put({ ...card, ...next, updatedAt: now });
    await db.reviewLogs.add(log);
  });
  return { previous: card, logId: log.id, rating, durationMs };
}

/**
 * Restores the card and removes the review. Review logs are otherwise never changed; undo is
 * the one exception, and it only ever touches the latest answer of the current session.
 */
export async function undoAnswer(answer: AnsweredCard): Promise<void> {
  await db.transaction("rw", db.cards, db.reviewLogs, async () => {
    await db.cards.put({ ...answer.previous, updatedAt: Date.now() });
    await db.reviewLogs.delete(answer.logId);
  });
}
