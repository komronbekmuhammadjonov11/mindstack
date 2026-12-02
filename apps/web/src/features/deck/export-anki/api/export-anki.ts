import type { Deck } from "@flashcard/shared";
import { studyDayStart } from "@flashcard/srs";
import wasmUrl from "sql.js/dist/sql-wasm-browser.wasm?url";
import { listCardsOfDecks } from "@/entities/card";
import { listDecks, subtreeIds } from "@/entities/deck";
import { getDeckConfig } from "@/entities/deck-config";
import { getNotes } from "@/entities/note";
import { db } from "@/shared/db";
import { buildAnkiPackage, type ExportImage } from "../lib/build-package";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

/**
 * A deck and its sub-decks as an Anki package (.apkg): cards, images, study progress and
 * review history. The exported deck becomes a top-level deck in Anki.
 */
export async function exportDeckToAnki(deckId: string): Promise<Blob> {
  // The config sets the day-start hour that studyDayStart uses.
  await getDeckConfig();
  const now = Date.now();
  const all = await listDecks();
  const ids = subtreeIds(all, deckId);
  const byId = new Map(all.map((deck) => [deck.id, deck]));
  const nameOf = (deck: Deck): string => {
    const parent = deck.parentId && deck.id !== deckId ? byId.get(deck.parentId) : undefined;
    return parent ? `${nameOf(parent)}::${deck.name}` : deck.name;
  };
  const decks = ids.flatMap((id) => {
    const deck = byId.get(id);
    return deck ? [{ id, name: nameOf(deck) }] : [];
  });

  const cards = await listCardsOfDecks(ids);
  const notes = await getNotes([...new Set(cards.map((card) => card.noteId))]);
  const logs = await db.reviewLogs
    .where("cardId")
    .anyOf(cards.map((card) => card.id))
    .toArray();

  const images = new Map<string, ExportImage>();
  const imageIds = [...new Set(notes.flatMap((note) => note.fields.Image || []))];
  for (const media of await db.media.bulkGet(imageIds)) {
    if (!media?.blob) continue;
    const extension = EXTENSIONS[media.mime] ?? "img";
    images.set(media.id, {
      name: `${media.id}.${extension}`,
      bytes: new Uint8Array(await media.blob.arrayBuffer()),
    });
  }

  const bytes = await buildAnkiPackage(
    { decks, notes, cards, logs, images, now, dayStart: studyDayStart(now) },
    new URL(wasmUrl, location.href).href,
  );
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/octet-stream" });
}
