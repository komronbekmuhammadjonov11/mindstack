import { CardState } from "@flashcard/shared";
import { DEFAULT_DAY_START_HOUR, studyDayEnd } from "./study-day.js";

/** The card fields the queue needs. Callers pass full cards and get the same objects back. */
export interface QueueCard {
  id: string;
  noteId: string;
  state: CardState;
  due: number;
  createdAt: number;
  suspended?: boolean;
  buriedUntil?: number | null;
}

/** A review given today, used for daily limits and sibling burying. */
export interface QueueLog {
  cardId: string;
  stateBefore: CardState;
}

export interface QueueLimits {
  newPerDay: number;
  reviewsPerDay: number;
  burySiblings: boolean;
}

export interface QueueInput<C extends QueueCard> {
  cards: readonly C[];
  /** Reviews of these cards since the start of the study day. */
  todayLogs: readonly QueueLog[];
  limits: QueueLimits;
  now: number;
  dayStartHour?: number;
}

export interface StudyQueue<C extends QueueCard> {
  /** Learning and relearning cards due now, earliest first. */
  learning: C[];
  /** Learning cards due later today, earliest first. */
  learningLater: C[];
  /** Review cards due today, within the daily limit, most overdue first. */
  review: C[];
  /** New cards within the daily limit, in the order they were added. */
  new: C[];
}

export interface QueueCounts {
  new: number;
  learning: number;
  review: number;
}

/** Learning cards due within this window are shown early when nothing else is left. */
export const LEARN_AHEAD_MS = 20 * 60_000;

export function buildQueue<C extends QueueCard>(input: QueueInput<C>): StudyQueue<C> {
  const { cards, todayLogs, limits, now } = input;
  const dayEnd = studyDayEnd(now, input.dayStartHour ?? DEFAULT_DAY_START_HOUR);

  let newIntroduced = 0;
  let reviewsDone = 0;
  const answeredToday = new Set<string>();
  for (const log of todayLogs) {
    if (log.stateBefore === CardState.New) newIntroduced++;
    if (log.stateBefore === CardState.Review) reviewsDone++;
    answeredToday.add(log.cardId);
  }

  // Once any card of a note has been answered today, its siblings wait until tomorrow,
  // so the answer to one card does not give away the other.
  const buriedNotes = new Set<string>();
  if (limits.burySiblings) {
    for (const card of cards) if (answeredToday.has(card.id)) buriedNotes.add(card.noteId);
  }
  const isBuried = (card: C) => buriedNotes.has(card.noteId) && !answeredToday.has(card.id);

  const learning: C[] = [];
  const learningLater: C[] = [];
  const review: C[] = [];
  const fresh: C[] = [];
  for (const card of cards) {
    if (card.suspended || (card.buriedUntil ?? 0) > now) continue;
    switch (card.state) {
      case CardState.Learning:
      case CardState.Relearning:
        if (card.due <= now) learning.push(card);
        else if (card.due < dayEnd) learningLater.push(card);
        break;
      case CardState.Review:
        if (card.due < dayEnd && !isBuried(card)) review.push(card);
        break;
      case CardState.New:
        if (!isBuried(card)) fresh.push(card);
        break;
    }
  }

  const byDue = (a: C, b: C) => a.due - b.due;
  const byCreated = (a: C, b: C) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1);
  return {
    learning: learning.sort(byDue),
    learningLater: learningLater.sort(byDue),
    review: review.sort(byDue).slice(0, Math.max(0, limits.reviewsPerDay - reviewsDone)),
    new: fresh.sort(byCreated).slice(0, Math.max(0, limits.newPerDay - newIntroduced)),
  };
}

export function queueCounts(queue: StudyQueue<QueueCard>): QueueCounts {
  return {
    new: queue.new.length,
    learning: queue.learning.length + queue.learningLater.length,
    review: queue.review.length,
  };
}

/**
 * The card to show next: learning cards that are due, then reviews, then new cards. When only
 * learning cards remain and the next one is due soon, it is shown early instead of making the
 * user wait.
 */
export function nextCard<C extends QueueCard>(queue: StudyQueue<C>, now: number): C | undefined {
  const upcoming = queue.learningLater[0];
  return (
    queue.learning[0] ??
    queue.review[0] ??
    queue.new[0] ??
    (upcoming && upcoming.due - now <= LEARN_AHEAD_MS ? upcoming : undefined)
  );
}
