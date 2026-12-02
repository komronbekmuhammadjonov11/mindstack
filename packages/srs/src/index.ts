import { type CardSrs, CardState, type Rating } from "@flashcard/shared";
import {
  createEmptyCard,
  type FSRS,
  type Card as FsrsCard,
  fsrs,
  type Grade,
  generatorParameters,
} from "ts-fsrs";

export interface SchedulerOptions {
  /** A review is scheduled for when the probability of recall drops to this level (0.7 – 0.97). */
  desiredRetention?: number;
  /** Longest allowed interval, in days. */
  maximumInterval?: number;
  /** Adds a small random offset to intervals so cards don't pile up on the same day. */
  enableFuzz?: boolean;
}

export interface ReviewResult {
  /** State after the answer. */
  next: CardSrs;
  /** State before the answer: recorded in the review log. */
  before: Pick<CardSrs, "state" | "stability" | "difficulty" | "scheduledDays">;
}

export type RatingPreview = Record<Rating, CardSrs>;

export interface Scheduler {
  /** Applies a single answer. */
  review(card: CardSrs, rating: Rating, now: number): ReviewResult;
  /** Where each of the four ratings would take the card (for the intervals shown on the buttons). */
  preview(card: CardSrs, now: number): RatingPreview;
}

/** State of a new, never-seen card. */
export function newCardSrs(now: number): CardSrs {
  return fromFsrs(createEmptyCard(new Date(now)));
}

export function createScheduler(options: SchedulerOptions = {}): Scheduler {
  const engine: FSRS = fsrs(
    generatorParameters({
      request_retention: options.desiredRetention ?? 0.9,
      maximum_interval: options.maximumInterval ?? 36500,
      enable_fuzz: options.enableFuzz ?? true,
    }),
  );

  return {
    review(card, rating, now) {
      const { card: next } = engine.next(toFsrs(card), new Date(now), rating as Grade);
      return {
        next: fromFsrs(next),
        before: {
          state: card.state,
          stability: card.stability,
          difficulty: card.difficulty,
          scheduledDays: card.scheduledDays,
        },
      };
    },
    preview(card, now) {
      const options = engine.repeat(toFsrs(card), new Date(now));
      return {
        1: fromFsrs(options[1].card),
        2: fromFsrs(options[2].card),
        3: fromFsrs(options[3].card),
        4: fromFsrs(options[4].card),
      };
    },
  };
}

/** Whether the card should be shown now. */
export function isDue(card: Pick<CardSrs, "due">, now: number): boolean {
  return card.due <= now;
}

/** Short interval label for the rating buttons, with Uzbek unit suffixes: "10m", "3k" (days), "2oy" (months). */
export function formatInterval(fromMs: number, toMs: number): string {
  const minutes = Math.max(1, Math.round((toMs - fromMs) / 60_000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}s`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}k`;
  if (days < 365) return `${Math.round(days / 30)}oy`;
  return `${(days / 365).toFixed(1).replace(/\.0$/, "")}y`;
}

function toFsrs(card: CardSrs): FsrsCard {
  return {
    due: new Date(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    scheduled_days: card.scheduledDays,
    learning_steps: card.learningSteps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.lastReview === null ? undefined : new Date(card.lastReview),
  } as FsrsCard;
}

function fromFsrs(card: FsrsCard): CardSrs {
  return {
    due: new Date(card.due).getTime(),
    stability: card.stability,
    difficulty: card.difficulty,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state as CardState,
    lastReview: card.last_review ? new Date(card.last_review).getTime() : null,
  };
}

export { CardState };
