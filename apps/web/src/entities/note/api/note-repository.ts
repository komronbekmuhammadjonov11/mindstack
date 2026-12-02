import type { Note } from "@flashcard/shared";
import { db, isLive } from "@/shared/db";

export async function getNote(id: string): Promise<Note | undefined> {
  const note = await db.notes.get(id);
  return note && isLive(note) ? note : undefined;
}

/** Live notes with the given IDs, in no particular order. */
export async function getNotes(ids: readonly string[]): Promise<Note[]> {
  const notes = await db.notes.bulkGet([...ids]);
  return notes.filter((note): note is Note => note !== undefined && isLive(note));
}

export async function listLiveNotes(): Promise<Note[]> {
  return db.notes.filter(isLive).toArray();
}
