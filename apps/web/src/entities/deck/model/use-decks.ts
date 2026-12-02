import type { Deck } from "@flashcard/shared";
import { useLiveQuery } from "dexie-react-hooks";
import { getDeck, listDecks } from "../api/deck-repository";

/** Updates itself when the database changes. Returns `undefined` until the first read completes. */
export function useDecks(): Deck[] | undefined {
  return useLiveQuery(listDecks);
}

/** `undefined` while loading, `null` when the deck does not exist or was deleted. */
export function useDeck(id: string): Deck | null | undefined {
  return useLiveQuery(async () => (await getDeck(id)) ?? null, [id]);
}
