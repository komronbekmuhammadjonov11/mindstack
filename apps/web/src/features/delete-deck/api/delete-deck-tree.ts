import { listCardsOfDecks, listCardsOfNote } from "@/entities/card";
import { listDecks, subtreeIds } from "@/entities/deck";
import { db, restoreRows, softDeleteRows } from "@/shared/db";

/**
 * Deletes a deck with its sub-decks and cards. A note goes too, unless some of its cards live
 * in another deck. Returns the deletion time, which `restoreDeckTree` takes to undo it.
 */
export async function deleteDeckTree(rootId: string): Promise<number> {
  const at = Date.now();
  await db.transaction("rw", db.decks, db.cards, db.notes, async () => {
    const deckIds = subtreeIds(await listDecks(), rootId);
    const cards = await listCardsOfDecks(deckIds);
    await softDeleteRows(db.decks, deckIds, at);
    await softDeleteRows(
      db.cards,
      cards.map((card) => card.id),
      at,
    );
    const orphaned: string[] = [];
    for (const noteId of new Set(cards.map((card) => card.noteId))) {
      if ((await listCardsOfNote(noteId)).length === 0) orphaned.push(noteId);
    }
    await softDeleteRows(db.notes, orphaned, at);
  });
  return at;
}

export async function restoreDeckTree(at: number): Promise<void> {
  await db.transaction("rw", db.decks, db.cards, db.notes, async () => {
    await restoreRows(db.decks, at);
    await restoreRows(db.cards, at);
    await restoreRows(db.notes, at);
  });
}
