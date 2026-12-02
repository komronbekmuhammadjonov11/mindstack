import type {
  Card,
  Deck,
  DeckConfig,
  MediaRecord,
  Note,
  NoteType,
  ReviewLog,
} from "@flashcard/shared";
import Dexie, { type EntityTable } from "dexie";
import { migrateToSimpleCards } from "./migrations/simple-cards";

/** A media record together with the file itself. */
export interface StoredMedia extends MediaRecord {
  blob: Blob;
}

/**
 * The on-device database (IndexedDB). The UI only ever reads from and writes to this;
 * exchanging data with the server happens separately, in the background.
 */
export const db = new Dexie("flashcard") as Dexie & {
  decks: EntityTable<Deck, "id">;
  deckConfigs: EntityTable<DeckConfig, "id">;
  noteTypes: EntityTable<NoteType, "id">;
  notes: EntityTable<Note, "id">;
  cards: EntityTable<Card, "id">;
  reviewLogs: EntityTable<ReviewLog, "id">;
  media: EntityTable<StoredMedia, "id">;
};

// Only indexed fields are listed here; all other fields are stored too.
// To change the schema, add a new version() instead of editing an existing one.
db.version(1).stores({
  decks: "id, parentId, updatedAt",
  noteTypes: "id, updatedAt",
  notes: "id, noteTypeId, updatedAt, *tags",
  cards: "id, noteId, deckId, [deckId+due], updatedAt",
  reviewLogs: "id, cardId, reviewedAt",
});
db.version(2).stores({
  deckConfigs: "id, updatedAt",
});
db.version(3).stores({
  media: "id, updatedAt",
});
db.version(4).stores({}).upgrade(migrateToSimpleCards);

/**
 * Asks the browser not to evict our data under storage pressure.
 * Called the first time the user creates data.
 */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (await navigator.storage?.persisted?.()) return;
    await navigator.storage?.persist?.();
  } catch {
    // The app works fine without it.
  }
}
