import type { Card } from "@flashcard/shared";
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
