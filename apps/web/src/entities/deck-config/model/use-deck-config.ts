import { DEFAULT_DECK_CONFIG, type DeckConfig } from "@flashcard/shared";
import { useLiveQuery } from "dexie-react-hooks";
import { getDeckConfig } from "../api/deck-config-repository";

/** The study options. Falls back to the defaults while loading, so callers never wait on it. */
export function useDeckConfig(): DeckConfig {
  return useLiveQuery(getDeckConfig) ?? DEFAULT_DECK_CONFIG;
}
