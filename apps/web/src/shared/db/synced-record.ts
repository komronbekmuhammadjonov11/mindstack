import { newId } from "@flashcard/shared";
import type { EntityTable } from "dexie";

interface SyncedRow {
  id: string;
  updatedAt: number;
  deletedAt: number | null;
}

/** The bookkeeping fields every new synced row starts with. */
export function newRecordFields(now: number) {
  return { id: newId(), createdAt: now, updatedAt: now, deletedAt: null };
}

export function isLive(row: { deletedAt: number | null }): boolean {
  return row.deletedAt === null;
}

/**
 * Marks rows as deleted instead of removing them, so sync can pass the deletion on to other
 * devices. Rows deleted together share `at`, which is what `restoreRows` uses to undo it.
 */
export async function softDeleteRows<T extends SyncedRow>(
  table: EntityTable<T, "id">,
  ids: readonly string[],
  at: number,
): Promise<void> {
  if (ids.length === 0) return;
  await table
    .where("id")
    .anyOf([...ids])
    .modify((row) => {
      row.deletedAt = at;
      row.updatedAt = at;
    });
}

/** Undoes a `softDeleteRows` call made at `at`. */
export async function restoreRows<T extends SyncedRow>(
  table: EntityTable<T, "id">,
  at: number,
): Promise<void> {
  const now = Date.now();
  await table
    .filter((row) => row.deletedAt === at)
    .modify((row) => {
      row.deletedAt = null;
      row.updatedAt = now;
    });
}
