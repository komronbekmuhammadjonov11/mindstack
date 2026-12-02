import { CardState, Rating } from "@flashcard/shared";
import { describe, expect, it } from "vitest";
import { createScheduler, describeInterval, isDue, newCardSrs } from "./index.js";

const NOW = Date.UTC(2026, 0, 1);
const DAY = 86_400_000;

describe("newCardSrs", () => {
  it("a new card is due immediately", () => {
    const card = newCardSrs(NOW);
    expect(card.state).toBe(CardState.New);
    expect(card.lastReview).toBeNull();
    expect(isDue(card, NOW)).toBe(true);
  });
});

describe("createScheduler", () => {
  const scheduler = createScheduler({ enableFuzz: false });

  it("Good moves a new card into learning", () => {
    const { next, before } = scheduler.review(newCardSrs(NOW), Rating.Good, NOW);
    expect(before.state).toBe(CardState.New);
    expect(next.state).toBe(CardState.Learning);
    expect(next.reps).toBe(1);
    expect(next.lastReview).toBe(NOW);
    expect(next.due).toBeGreaterThan(NOW);
    expect(next.due - NOW).toBeLessThan(DAY);
  });

  it("Easy graduates a new card straight to review", () => {
    const { next } = scheduler.review(newCardSrs(NOW), Rating.Easy, NOW);
    expect(next.state).toBe(CardState.Review);
    expect(next.scheduledDays).toBeGreaterThanOrEqual(1);
  });

  it("a higher rating gives a longer interval", () => {
    const preview = scheduler.preview(newCardSrs(NOW), NOW);
    expect(preview[Rating.Again].due).toBeLessThanOrEqual(preview[Rating.Hard].due);
    expect(preview[Rating.Hard].due).toBeLessThanOrEqual(preview[Rating.Good].due);
    expect(preview[Rating.Good].due).toBeLessThan(preview[Rating.Easy].due);
  });

  it("preview and review agree", () => {
    const card = newCardSrs(NOW);
    const preview = scheduler.preview(card, NOW);
    expect(scheduler.review(card, Rating.Good, NOW).next).toEqual(preview[Rating.Good]);
  });

  it("forgetting a review card increments lapses", () => {
    const learned = scheduler.review(newCardSrs(NOW), Rating.Easy, NOW).next;
    const later = learned.due;
    const { next } = scheduler.review(learned, Rating.Again, later);
    expect(next.lapses).toBe(1);
    expect(next.state).toBe(CardState.Relearning);
  });

  it("does not mutate the input card", () => {
    const card = newCardSrs(NOW);
    const copy = { ...card };
    scheduler.review(card, Rating.Good, NOW);
    expect(card).toEqual(copy);
  });
});

describe("describeInterval", () => {
  it.each([
    [10 * 60_000, { value: 10, unit: "minute" }],
    [3 * 3_600_000, { value: 3, unit: "hour" }],
    [4 * DAY, { value: 4, unit: "day" }],
    [60 * DAY, { value: 2, unit: "month" }],
    [365 * DAY, { value: 1, unit: "year" }],
    [548 * DAY, { value: 1.5, unit: "year" }],
    [0, { value: 1, unit: "minute" }],
  ])("%d ms → %o", (ms, expected) => {
    expect(describeInterval(NOW, NOW + ms)).toEqual(expected);
  });
});
