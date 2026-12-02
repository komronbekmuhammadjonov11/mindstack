import type { Card, DeckConfig } from "@flashcard/shared";
import { buildQueue, type StudyQueue } from "@flashcard/srs";
import type { StudyData } from "../api/study-data";

/** The study queue for a set of decks (usually a deck and its sub-decks). */
export function studyQueueFor(
  deckIds: Iterable<string>,
  data: StudyData,
  config: DeckConfig,
  now: number,
): StudyQueue<Card> {
  const decks = new Set(deckIds);
  const cards = data.cards.filter((card) => decks.has(card.deckId));
  const cardIds = new Set(cards.map((card) => card.id));
  return buildQueue({
    cards,
    todayLogs: data.todayLogs.filter((log) => cardIds.has(log.cardId)),
    limits: config,
    now,
  });
}

const DEFAULT_SECONDS_PER_CARD = 10;

/** Rough study time in minutes, based on how long today's answers took. */
export function estimateMinutes(cardCount: number, data: StudyData): number {
  if (cardCount === 0) return 0;
  const total = data.todayLogs.reduce((sum, log) => sum + log.durationMs, 0);
  const secondsPerCard = data.todayLogs.length
    ? total / data.todayLogs.length / 1000
    : DEFAULT_SECONDS_PER_CARD;
  return Math.max(1, Math.round((cardCount * secondsPerCard) / 60));
}
