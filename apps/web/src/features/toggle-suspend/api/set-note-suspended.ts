import { db, isLive } from "@/shared/db";

/** Suspends or turns back on every card of a note. */
export async function setNoteSuspended(noteId: string, suspended: boolean): Promise<void> {
  const now = Date.now();
  await db.cards
    .where("noteId")
    .equals(noteId)
    .filter(isLive)
    .modify((card) => {
      card.suspended = suspended;
      card.updatedAt = now;
    });
}
