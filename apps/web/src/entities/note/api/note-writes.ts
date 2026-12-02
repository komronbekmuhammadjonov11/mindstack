import type { Card, Note } from "@flashcard/shared";
import { newCardSrs } from "@flashcard/srs";
import {
  db,
  isLive,
  newRecordFields,
  requestPersistentStorage,
  restoreRows,
  softDeleteRows,
} from "@/shared/db";
import { cardOrdinals } from "../lib/note-shape";

type Fields = Record<string, string>;

export interface NoteDraft {
  deckId: string;
  noteTypeId: string;
  fields: Fields;
  tags: string[];
}

function newCard(noteId: string, deckId: string, templateIndex: number, now: number): Card {
  return {
    ...newRecordFields(now),
    ...newCardSrs(now),
    noteId,
    deckId,
    templateIndex,
    suspended: false,
    buriedUntil: null,
  };
}

/** Adds notes together with their cards. Notes keep the order given, which is the study order. */
export async function insertNotes(drafts: readonly NoteDraft[]): Promise<void> {
  const start = Date.now();
  const notes: Note[] = [];
  const cards: Card[] = [];
  drafts.forEach((draft, index) => {
    // New cards are studied in creation order, so give each note its own millisecond.
    const now = start + index;
    const note: Note = {
      ...newRecordFields(now),
      noteTypeId: draft.noteTypeId,
      fields: draft.fields,
      tags: draft.tags,
    };
    notes.push(note);
    for (const ordinal of cardOrdinals(draft.noteTypeId)) {
      cards.push(newCard(note.id, draft.deckId, ordinal, now));
    }
  });
  await db.transaction("rw", db.notes, db.cards, async () => {
    await db.notes.bulkAdd(notes);
    await db.cards.bulkAdd(cards);
  });
  void requestPersistentStorage();
}

/**
 * Saves edits and brings the cards in line with them: cards that should exist are kept (with
 * their review history) or brought back, and cards that no longer apply are deleted. Turning
 * the reverse card off and on again therefore restores its history.
 */
export async function updateNote(
  note: Note,
  changes: { noteTypeId: string; fields: Fields; tags: string[] },
  fallbackDeckId: string,
): Promise<void> {
  const now = Date.now();
  const ordinals = cardOrdinals(changes.noteTypeId);
  await db.transaction("rw", db.notes, db.cards, async () => {
    await db.notes.put({ ...note, ...changes, updatedAt: now });
    const cards = await db.cards.where("noteId").equals(note.id).toArray();
    const wanted = new Set(ordinals);
    const deckId = cards.find(isLive)?.deckId ?? fallbackDeckId;
    for (const card of cards) {
      const keep = wanted.has(card.templateIndex);
      if (keep && !isLive(card))
        await db.cards.update(card.id, { deletedAt: null, updatedAt: now });
      if (!keep && isLive(card)) await db.cards.update(card.id, { deletedAt: now, updatedAt: now });
    }
    const existing = new Set(cards.map((card) => card.templateIndex));
    const missing = ordinals.filter((ordinal) => !existing.has(ordinal));
    await db.cards.bulkAdd(missing.map((ordinal) => newCard(note.id, deckId, ordinal, now)));
  });
}

/** Deletes a note and its cards. Returns the deletion time, which `restoreNote` takes to undo it. */
export function deleteNote(id: string): Promise<number> {
  return deleteNotes([id]);
}

/** Deletes several notes and their cards at once; one `restoreNote` call brings them all back. */
export async function deleteNotes(ids: readonly string[]): Promise<number> {
  const at = Date.now();
  await db.transaction("rw", db.notes, db.cards, async () => {
    const cards = await db.cards
      .where("noteId")
      .anyOf([...ids])
      .filter(isLive)
      .toArray();
    await softDeleteRows(db.notes, ids, at);
    await softDeleteRows(
      db.cards,
      cards.map((card) => card.id),
      at,
    );
  });
  return at;
}

export async function restoreNote(at: number): Promise<void> {
  await db.transaction("rw", db.notes, db.cards, async () => {
    await restoreRows(db.notes, at);
    await restoreRows(db.cards, at);
  });
}
