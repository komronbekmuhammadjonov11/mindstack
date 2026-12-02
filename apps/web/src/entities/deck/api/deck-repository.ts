import type { Deck } from "@flashcard/shared";
import { db, isLive, newRecordFields, requestPersistentStorage } from "@/shared/db";

export async function createDeck(input: { name: string; parentId?: string | null }): Promise<Deck> {
  // No zod validation here: the data comes from our own forms, and zod would add noticeable
  // weight to the initial bundle. Validation happens at the boundaries: sync and import.
  const deck: Deck = {
    ...newRecordFields(Date.now()),
    name: input.name.trim(),
    description: "",
    parentId: input.parentId ?? null,
    frontLang: null,
    backLang: null,
    autoSpeak: false,
    typeAnswer: false,
  };
  await db.decks.add(deck);
  void requestPersistentStorage();
  return deck;
}

export type DeckOptions = Pick<Deck, "frontLang" | "backLang" | "autoSpeak" | "typeAnswer">;

export async function updateDeckOptions(id: string, changes: Partial<DeckOptions>): Promise<void> {
  await db.decks.update(id, { ...changes, updatedAt: Date.now() });
}

export async function renameDeck(id: string, name: string): Promise<void> {
  await db.decks.update(id, { name: name.trim(), updatedAt: Date.now() });
}

/** Decks that are not deleted, in no particular order. */
export async function listDecks(): Promise<Deck[]> {
  return db.decks.filter(isLive).toArray();
}

export async function getDeck(id: string): Promise<Deck | undefined> {
  const deck = await db.decks.get(id);
  return deck && isLive(deck) ? deck : undefined;
}
