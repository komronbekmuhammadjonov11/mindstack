import {
  type Card,
  CardState,
  newId,
  type Rating,
  Rating as Ratings,
  type ReviewLog,
} from "@flashcard/shared";
import { type Scheduler, studyDayEnd } from "@flashcard/srs";
import { db } from "@/shared/db";

/** After this many lapses a card is a "leech": it is suspended and its note tagged. */
const LEECH_THRESHOLD = 8;
/** ...and again every few lapses after that, if the user turned it back on. */
const LEECH_REPEAT = 4;
export const LEECH_TAG = "leech";

/** Anything done to a card during a session, with what is needed to take it back. */
export interface SessionChange {
  previous: Card;
  /** Set for answers. */
  logId?: string;
  rating?: Rating;
  durationMs?: number;
  /** The note's tags before a leech tag was added. */
  previousTags?: { noteId: string; tags: string[] };
  /** The answer made the card a leech. */
  leech?: boolean;
}

function isLeechLapse(card: Card, rating: Rating, lapses: number): boolean {
  return (
    rating === Ratings.Again &&
    card.state === CardState.Review &&
    lapses >= LEECH_THRESHOLD &&
    (lapses - LEECH_THRESHOLD) % LEECH_REPEAT === 0
  );
}

/** Schedules the card and records the review in one transaction. */
export async function answerCard(
  card: Card,
  rating: Rating,
  options: { scheduler: Scheduler; now: number; durationMs: number },
): Promise<SessionChange> {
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
  const leech = isLeechLapse(card, rating, next.lapses);
  let previousTags: SessionChange["previousTags"];
  await db.transaction("rw", db.cards, db.reviewLogs, db.notes, async () => {
    await db.cards.put({ ...card, ...next, suspended: card.suspended || leech, updatedAt: now });
    await db.reviewLogs.add(log);
    if (leech) {
      const note = await db.notes.get(card.noteId);
      if (note && !note.tags.includes(LEECH_TAG)) {
        previousTags = { noteId: note.id, tags: note.tags };
        await db.notes.update(note.id, { tags: [...note.tags, LEECH_TAG], updatedAt: now });
      }
    }
  });
  return { previous: card, logId: log.id, rating, durationMs, leech, previousTags };
}

/** Hides the card until the next study day. */
export async function buryCard(card: Card): Promise<SessionChange> {
  const now = Date.now();
  await db.cards.update(card.id, { buriedUntil: studyDayEnd(now), updatedAt: now });
  return { previous: card };
}

/** Leaves the card out of study until it is turned back on. */
export async function suspendCard(card: Card): Promise<SessionChange> {
  await db.cards.update(card.id, { suspended: true, updatedAt: Date.now() });
  return { previous: card };
}

/**
 * Restores the card and removes the review. Review logs are otherwise never changed; undo is
 * the one exception, and it only ever touches the latest change of the current session.
 */
export async function undoChange(change: SessionChange): Promise<void> {
  const now = Date.now();
  await db.transaction("rw", db.cards, db.reviewLogs, db.notes, async () => {
    await db.cards.put({ ...change.previous, updatedAt: now });
    if (change.logId) await db.reviewLogs.delete(change.logId);
    if (change.previousTags) {
      await db.notes.update(change.previousTags.noteId, {
        tags: change.previousTags.tags,
        updatedAt: now,
      });
    }
  });
}
