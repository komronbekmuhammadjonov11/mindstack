import { type Card, CardState, Rating, type ReviewLog } from "@flashcard/shared";

/** Ways to study beyond the day's normal queue. */
export const STUDY_MODES = ["normal", "ahead", "forgotten", "extraNew", "practice"] as const;
export type StudyMode = (typeof STUDY_MODES)[number];
export type CustomStudyMode = Exclude<StudyMode, "normal">;

export function isStudyMode(value: unknown): value is StudyMode {
  return STUDY_MODES.includes(value as StudyMode);
}

const DAY_MS = 86_400_000;
/** "Review ahead" looks this far into the future. */
export const AHEAD_DAYS = 7;
/** "More new cards" adds this many beyond the daily limit. */
export const EXTRA_NEW = 10;
/** A practice round is at most this long. */
export const PRACTICE_SIZE = 50;

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other] as T, result[index] as T];
  }
  return result;
}

/**
 * The cards a custom session goes through, in order. Fixed when the session starts, so it has
 * a clear end.
 */
export function customPool(
  mode: CustomStudyMode,
  cards: readonly Card[],
  todayLogs: readonly ReviewLog[],
  now: number,
): string[] {
  const active = cards.filter((card) => !card.suspended);
  switch (mode) {
    case "ahead":
      return active
        .filter((card) => card.state === CardState.Review && card.due < now + AHEAD_DAYS * DAY_MS)
        .sort((a, b) => a.due - b.due)
        .map((card) => card.id);
    case "forgotten": {
      const forgotten = new Set(
        todayLogs.filter((log) => log.rating === Rating.Again).map((log) => log.cardId),
      );
      return active.filter((card) => forgotten.has(card.id)).map((card) => card.id);
    }
    case "extraNew":
      return active
        .filter((card) => card.state === CardState.New)
        .sort((a, b) => a.createdAt - b.createdAt)
        .slice(0, EXTRA_NEW)
        .map((card) => card.id);
    case "practice":
      return shuffle(active)
        .slice(0, PRACTICE_SIZE)
        .map((card) => card.id);
  }
}

/** How many cards each custom mode would offer right now. */
export function customStudyCounts(
  cards: readonly Card[],
  todayLogs: readonly ReviewLog[],
  now: number,
): Record<CustomStudyMode, number> {
  return {
    ahead: customPool("ahead", cards, todayLogs, now).length,
    forgotten: customPool("forgotten", cards, todayLogs, now).length,
    extraNew: customPool("extraNew", cards, todayLogs, now).length,
    practice: Math.min(PRACTICE_SIZE, cards.filter((card) => !card.suspended).length),
  };
}
