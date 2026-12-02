import { type Card, CardState } from "@flashcard/shared";
import type { StudyData } from "../api/study-data";

export interface CardTotals {
  total: number;
  /** Cards that have graduated to review: what the user can be said to know. */
  learned: number;
  reviewedToday: number;
}

export function cardTotals(data: StudyData, deckIds: Iterable<string>): CardTotals {
  const decks = new Set(deckIds);
  const inScope = new Set<string>();
  let total = 0;
  let learned = 0;
  for (const card of data.cards as Card[]) {
    if (!decks.has(card.deckId)) continue;
    inScope.add(card.id);
    total++;
    if (card.state === CardState.Review) learned++;
  }
  const reviewedToday = data.todayLogs.filter((log) => inScope.has(log.cardId)).length;
  return { total, learned, reviewedToday };
}
