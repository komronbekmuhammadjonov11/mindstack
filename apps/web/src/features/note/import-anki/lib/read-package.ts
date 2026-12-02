import { strFromU8, unzipSync } from "fflate";
import { decompress } from "fzstd";
import initSqlJs, { type Database } from "sql.js";
import { protobufFields } from "./protobuf";

/* Reads an Anki .apkg/.colpkg into plain data. Runs in a worker; no DOM here. */

export interface AnkiNoteType {
  kind: "standard" | "cloze";
  templateCount: number;
}

export interface AnkiNote {
  id: number;
  noteTypeId: number;
  fields: string[];
  tags: string[];
}

export interface AnkiCard {
  id: number;
  noteId: number;
  deckId: number;
  ord: number;
  /** 0 new, 1 learning, 2 review, 3 relearning. */
  type: number;
  /** -1 suspended. */
  queue: number;
  due: number;
  ivl: number;
  factor: number;
  reps: number;
  lapses: number;
  /** JSON; holds FSRS memory state ("s", "d") for collections that used FSRS. */
  data: string;
}

export interface AnkiReview {
  id: number;
  cardId: number;
  ease: number;
  time: number;
  type: number;
  lastIvl: number;
}

export interface AnkiPackage {
  /** Collection creation time in seconds; review due dates count days from it. */
  created: number;
  /** Deck id → path of names, e.g. ["English", "Verbs"]. */
  decks: Record<number, string[]>;
  noteTypes: Record<number, AnkiNoteType>;
  notes: AnkiNote[];
  cards: AnkiCard[];
  reviews: AnkiReview[];
  /** File name → contents. */
  media: Record<string, Uint8Array>;
}

const ZSTD_MAGIC = [0x28, 0xb5, 0x2f, 0xfd];
const isZstd = (bytes: Uint8Array) => ZSTD_MAGIC.every((byte, index) => bytes[index] === byte);
const unpack = (bytes: Uint8Array) => (isZstd(bytes) ? decompress(bytes) : bytes);

function rows<T>(db: Database, sql: string): T[] {
  const [result] = db.exec(sql);
  if (!result) return [];
  return result.values.map((values) =>
    Object.fromEntries(result.columns.map((column, index) => [column, values[index]])),
  ) as T[];
}

/** Media index → file name. Newer packages use a zstd-compressed protobuf, older ones JSON. */
function mediaNames(file: Uint8Array | undefined): string[] {
  if (!file) return [];
  const bytes = unpack(file);
  if (bytes[0] === 0x7b) {
    const map = JSON.parse(strFromU8(bytes)) as Record<string, string>;
    const names: string[] = [];
    for (const [index, name] of Object.entries(map)) names[Number(index)] = name;
    return names;
  }
  const names: string[] = [];
  for (const [field, , entry] of protobufFields(bytes)) {
    if (field !== 1 || typeof entry === "number") continue;
    for (const [inner, , value] of protobufFields(entry)) {
      if (inner === 1 && typeof value !== "number") names.push(new TextDecoder().decode(value));
    }
  }
  return names;
}

export async function readAnkiPackage(bytes: Uint8Array, wasmUrl: string): Promise<AnkiPackage> {
  const files = unzipSync(bytes);
  // Newer Anki writes collection.anki21b (zstd) and keeps a stub collection.anki2 for old versions.
  const collection =
    files["collection.anki21b"] ?? files["collection.anki21"] ?? files["collection.anki2"];
  if (!collection) throw new Error("not-anki");

  const SQL = await initSqlJs({ locateFile: () => wasmUrl });
  const db = new SQL.Database(unpack(collection));
  try {
    const [col] = rows<{ crt: number; models: string; decks: string }>(
      db,
      "select crt, models, decks from col",
    );
    if (!col) throw new Error("not-anki");
    const modern =
      rows(db, "select name from sqlite_master where type = 'table' and name = 'notetypes'")
        .length > 0;

    const decks: Record<number, string[]> = {};
    const noteTypes: Record<number, AnkiNoteType> = {};
    if (modern) {
      for (const deck of rows<{ id: number; name: string }>(db, "select id, name from decks")) {
        decks[deck.id] = deck.name.split("\x1f");
      }
      const templates = new Map(
        rows<{ ntid: number; count: number }>(
          db,
          "select ntid, count(*) as count from templates group by ntid",
        ).map((row) => [row.ntid, row.count]),
      );
      for (const type of rows<{ id: number; config: Uint8Array }>(
        db,
        "select id, config from notetypes",
      )) {
        let kind: AnkiNoteType["kind"] = "standard";
        for (const [field, , value] of protobufFields(type.config))
          if (field === 1 && value === 1) kind = "cloze";
        noteTypes[type.id] = { kind, templateCount: templates.get(type.id) ?? 1 };
      }
    } else {
      for (const [id, deck] of Object.entries(
        JSON.parse(col.decks || "{}") as Record<string, { name: string }>,
      )) {
        decks[Number(id)] = deck.name.split("::");
      }
      const models = JSON.parse(col.models || "{}") as Record<
        string,
        { type: number; tmpls: unknown[] }
      >;
      for (const [id, model] of Object.entries(models)) {
        noteTypes[Number(id)] = {
          kind: model.type === 1 ? "cloze" : "standard",
          templateCount: model.tmpls.length,
        };
      }
    }

    const notes = rows<{ id: number; mid: number; tags: string; flds: string }>(
      db,
      "select id, mid, tags, flds from notes",
    ).map((note) => ({
      id: note.id,
      noteTypeId: note.mid,
      fields: note.flds.split("\x1f"),
      tags: note.tags.trim().split(/\s+/).filter(Boolean),
    }));
    const cards = rows<AnkiCard>(
      db,
      "select id, nid as noteId, did as deckId, ord, type, queue, due, ivl, factor, reps, lapses, data from cards",
    );
    const reviews = rows<AnkiReview>(
      db,
      "select id, cid as cardId, ease, time, type, lastIvl from revlog",
    );

    const media: Record<string, Uint8Array> = {};
    mediaNames(files.media).forEach((name, index) => {
      const file = files[String(index)];
      if (name && file) media[name] = unpack(file);
    });

    return { created: col.crt, decks, noteTypes, notes, cards, reviews, media };
  } finally {
    db.close();
  }
}
