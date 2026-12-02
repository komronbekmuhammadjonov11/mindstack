import type { Deck } from "@flashcard/shared";
import { useLiveQuery } from "dexie-react-hooks";
import { listDecks } from "../api/deck-repository";

/** Updates itself when the database changes. Returns `undefined` until the first read completes. */
export function useDecks(): Deck[] | undefined {
  return useLiveQuery(listDecks);
}
