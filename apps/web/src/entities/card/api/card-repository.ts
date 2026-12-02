import type { Card, ReviewLog } from "@flashcard/shared";
import { db, isLive } from "@/shared/db";

export async function listCardsOfDecks(deckIds: readonly string[]): Promise<Card[]> {
  return db.cards
    .where("deckId")
    .anyOf([...deckIds])
    .filter(isLive)
    .toArray();
}

/** All cards of a note, including deleted ones when asked (used to bring a card back). */
export async function listCardsOfNote(
  noteId: string,
  { includeDeleted = false } = {},
): Promise<Card[]> {
  const cards = await db.cards.where("noteId").equals(noteId).toArray();
  return includeDeleted ? cards : cards.filter(isLive);
}

export async function listLiveCards(): Promise<Card[]> {
  return db.cards.filter(isLive).toArray();
}

export async function listReviewLogsSince(time: number): Promise<ReviewLog[]> {
  return db.reviewLogs.where("reviewedAt").aboveOrEqual(time).toArray();
}

export async function countReviewLogs(): Promise<number> {
  return db.reviewLogs.count();
}
