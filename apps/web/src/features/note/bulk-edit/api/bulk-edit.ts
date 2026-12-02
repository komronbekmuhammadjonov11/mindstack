import { db, isLive } from "@/shared/db";

function cardsOf(noteIds: readonly string[]) {
  return db.cards
    .where("noteId")
    .anyOf([...noteIds])
    .filter(isLive);
}

/** Moves every card of the notes into one deck. */
export async function moveNotes(noteIds: readonly string[], deckId: string): Promise<void> {
  const now = Date.now();
  await cardsOf(noteIds).modify((card) => {
    card.deckId = deckId;
    card.updatedAt = now;
  });
}

export async function setNotesSuspended(
  noteIds: readonly string[],
  suspended: boolean,
): Promise<void> {
  const now = Date.now();
  await cardsOf(noteIds).modify((card) => {
    card.suspended = suspended;
    card.updatedAt = now;
  });
}

/** Adds a tag to each note that does not have it yet. */
export async function tagNotes(noteIds: readonly string[], tag: string): Promise<void> {
  const now = Date.now();
  await db.notes
    .where("id")
    .anyOf([...noteIds])
    .filter((note) => isLive(note) && !note.tags.includes(tag))
    .modify((note) => {
      note.tags = [...note.tags, tag];
      note.updatedAt = now;
    });
}
