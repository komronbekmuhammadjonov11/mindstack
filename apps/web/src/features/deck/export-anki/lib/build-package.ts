import {
  BuiltinNoteTypeId,
  type Card,
  CardField,
  CardState,
  type Note,
  type ReviewLog,
} from "@flashcard/shared";
import { strToU8, zipSync } from "fflate";
import initSqlJs from "sql.js";
import {
  COLLECTION_SQL,
  collectionConfigJson,
  deckConfigJson,
  deckJson,
  noteTypeJson,
} from "./anki-schema";

const DAY_MS = 86_400_000;
/** Anki caps a review's recorded answer time at a minute too. */
const MAX_ANSWER_MS = 60_000;

export interface ExportImage {
  /** File name inside the package, e.g. "<sha-256>.jpg". */
  name: string;
  bytes: Uint8Array;
}

export interface ExportInput {
  /** Decks to create, with their full Anki name ("Parent::Child"). */
  decks: { id: string; name: string }[];
  notes: Note[];
  cards: Card[];
  logs: ReviewLog[];
  /** Media ID → file. */
  images: Map<string, ExportImage>;
  now: number;
  /** Start of today's study day; Anki counts review due dates in days from it. */
  dayStart: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "<br>");
}

/** Anki's duplicate check: the first 8 hex digits of the SHA-1 of the first field. */
async function checksum(text: string): Promise<number> {
  const digest = await crypto.subtle.digest("SHA-1", strToU8(text));
  return new DataView(digest).getUint32(0);
}

/** Anki's card type and queue: 0 new, 1 learning, 2 review, 3 relearning. */
function schedule(card: Card, dayStart: number, position: number) {
  const queue = (normal: number) => (card.suspended ? -1 : normal);
  const memory = JSON.stringify({ s: card.stability, d: card.difficulty });
  switch (card.state) {
    case CardState.New:
      return { type: 0, queue: queue(0), due: position, ivl: 0, left: 0, data: "{}" };
    case CardState.Review:
      return {
        type: 2,
        queue: queue(2),
        due: Math.floor((card.due - dayStart) / DAY_MS),
        ivl: Math.max(1, card.scheduledDays),
        left: 0,
        data: memory,
      };
    default:
      // (Re)learning cards are due at a moment, in seconds, with one step left.
      return {
        type: card.state === CardState.Relearning ? 3 : 1,
        queue: queue(1),
        due: Math.floor(card.due / 1000),
        ivl: card.state === CardState.Relearning ? Math.max(1, card.scheduledDays) : 0,
        left: 1001,
        data: memory,
      };
  }
}

/**
 * Builds an .apkg: a zip with a schema-11 collection, a JSON media index and the media files
 * named "0", "1", …. Notes keep their Mindstack ID as the Anki GUID, so importing the same
 * export again updates notes instead of duplicating them.
 */
export async function buildAnkiPackage(input: ExportInput, wasmUrl: string): Promise<Uint8Array> {
  const SQL = await initSqlJs({ locateFile: () => wasmUrl });
  const db = new SQL.Database();
  const mod = Math.floor(input.now / 1000);
  // Anki IDs are millisecond timestamps; counting up from now keeps them unique.
  let nextId = input.now;
  const newId = () => nextId++;

  try {
    db.run(COLLECTION_SQL);

    const deckIds = new Map(input.decks.map((deck) => [deck.id, newId()]));
    const firstDeck = deckIds.values().next().value ?? 1;
    const basicId = newId();
    const reversedId = newId();
    const decks: Record<string, unknown> = { "1": deckJson(1, "Default", mod) };
    for (const deck of input.decks) {
      const id = deckIds.get(deck.id) ?? 1;
      decks[String(id)] = deckJson(id, deck.name, mod);
    }
    const models = {
      [basicId]: noteTypeJson(basicId, "Mindstack", false, firstDeck, mod),
      [reversedId]: noteTypeJson(reversedId, "Mindstack (and reverse)", true, firstDeck, mod),
    };

    const imageIndex = new Map<string, number>();
    const mediaNames: Record<string, string> = {};
    const files: Record<string, Uint8Array> = {};
    const noteIds = new Map<string, number>();
    db.run("begin");
    const insertNote = db.prepare("insert into notes values (?,?,?,?,?,?,?,?,?,?,?)");
    for (const note of input.notes) {
      const fields = note.fields;
      const imageId = fields[CardField.Image] ?? "";
      const image = imageId ? input.images.get(imageId) : undefined;
      if (image && !imageIndex.has(imageId)) {
        const index = imageIndex.size;
        imageIndex.set(imageId, index);
        mediaNames[String(index)] = image.name;
        files[String(index)] = image.bytes;
      }
      const front = fields[CardField.Front] ?? "";
      const values = [
        escapeHtml(front),
        escapeHtml(fields[CardField.Back] ?? ""),
        escapeHtml(fields[CardField.Description] ?? ""),
        image ? `<img src="${escapeHtml(image.name)}">` : "",
      ];
      const tags = note.tags.map((tag) => tag.replace(/\s+/g, "_"));
      const id = newId();
      noteIds.set(note.id, id);
      insertNote.run([
        id,
        note.id,
        note.noteTypeId === BuiltinNoteTypeId.BasicReversed ? reversedId : basicId,
        Math.floor(note.updatedAt / 1000),
        -1,
        tags.length ? ` ${tags.join(" ")} ` : "",
        values.join("\x1f"),
        front,
        await checksum(front),
        0,
        "",
      ]);
    }
    insertNote.free();

    const cardIds = new Map<string, number>();
    const insertCard = db.prepare("insert into cards values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
    let position = 0;
    const ordered = [...input.cards].sort((a, b) => a.createdAt - b.createdAt);
    for (const card of ordered) {
      const noteId = noteIds.get(card.noteId);
      const deckId = deckIds.get(card.deckId);
      if (noteId === undefined || deckId === undefined) continue;
      const id = newId();
      cardIds.set(card.id, id);
      const s = schedule(card, input.dayStart, card.state === CardState.New ? position++ : 0);
      insertCard.run([
        id,
        noteId,
        deckId,
        card.templateIndex,
        Math.floor(card.updatedAt / 1000),
        -1,
        s.type,
        s.queue,
        s.due,
        s.ivl,
        2500,
        card.reps,
        card.lapses,
        s.left,
        0,
        0,
        0,
        s.data,
      ]);
    }
    insertCard.free();

    // Each log stores the interval before the answer; the one after is the next log's, or the
    // card's current interval for the latest answer.
    const cardsById = new Map(input.cards.map((card) => [card.id, card]));
    const logs = [...input.logs].sort((a, b) => a.reviewedAt - b.reviewedAt);
    const nextIvl = new Map<string, number>();
    const after = new Map<string, number>();
    for (let index = logs.length - 1; index >= 0; index--) {
      const log = logs[index];
      if (!log) continue;
      after.set(log.id, nextIvl.get(log.cardId) ?? cardsById.get(log.cardId)?.scheduledDays ?? 0);
      nextIvl.set(log.cardId, log.scheduledDaysBefore);
    }
    const insertLog = db.prepare("insert into revlog values (?,?,?,?,?,?,?,?,?)");
    let lastLogId = 0;
    for (const log of logs) {
      const cardId = cardIds.get(log.cardId);
      if (cardId === undefined) continue;
      const id = Math.max(log.reviewedAt, lastLogId + 1);
      lastLogId = id;
      const type =
        log.stateBefore === CardState.Review ? 1 : log.stateBefore === CardState.Relearning ? 2 : 0;
      insertLog.run([
        id,
        cardId,
        -1,
        log.rating,
        after.get(log.id) ?? 0,
        log.scheduledDaysBefore,
        2500,
        Math.min(log.durationMs, MAX_ANSWER_MS),
        type,
      ]);
    }
    insertLog.free();

    db.run("insert into col values (1,?,?,?,11,0,0,0,?,?,?,?,'{}')", [
      Math.floor(input.dayStart / 1000),
      input.now,
      input.now,
      JSON.stringify(collectionConfigJson(basicId, position)),
      JSON.stringify(models),
      JSON.stringify(decks),
      JSON.stringify(deckConfigJson(mod)),
    ]);
    db.run("commit");

    return zipSync({
      "collection.anki2": db.export(),
      media: strToU8(JSON.stringify(mediaNames)),
      ...files,
    });
  } finally {
    db.close();
  }
}
