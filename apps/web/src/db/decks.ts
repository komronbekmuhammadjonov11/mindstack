import { type Deck, newId } from "@flashcard/shared";
import { useLiveQuery } from "dexie-react-hooks";
import { db, requestPersistentStorage } from "./db";

export async function createDeck(input: { name: string; parentId?: string | null }): Promise<Deck> {
  const now = Date.now();
  // No zod validation here: the data comes from our own form, and zod would add noticeable
  // weight to the initial bundle. Validation happens at the boundaries: sync and import.
  const deck: Deck = {
    id: newId(),
    name: input.name.trim(),
    description: "",
    parentId: input.parentId ?? null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  await db.decks.add(deck);
  void requestPersistentStorage();
  return deck;
}

/** Soft delete: the row stays and is marked deleted so sync can propagate it to other devices. */
export async function deleteDeck(id: string): Promise<void> {
  const now = Date.now();
  await db.decks.update(id, { deletedAt: now, updatedAt: now });
}

export async function restoreDeck(id: string): Promise<void> {
  await db.decks.update(id, { deletedAt: null, updatedAt: Date.now() });
}

/** Updates itself when the database changes. Returns `undefined` until the first read completes. */
export function useDecks(): Deck[] | undefined {
  return useLiveQuery(async () => {
    const decks = await db.decks.filter((deck) => deck.deletedAt === null).toArray();
    return decks.sort((a, b) => a.name.localeCompare(b.name));
  });
}
