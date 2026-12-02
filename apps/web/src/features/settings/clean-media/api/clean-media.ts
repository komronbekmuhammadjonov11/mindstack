import { CardField, type MediaCleanupResponse } from "@flashcard/shared";
import { apiRequest } from "@/shared/api";
import { db } from "@/shared/db";
import { syncNow } from "@/shared/sync";

const DAY_MS = 86_400_000;

export interface UnusedMedia {
  ids: string[];
  /** Space their files take on this device. */
  bytes: number;
}

/**
 * Images no note uses. A grace period protects an image just added in the editor but not saved
 * yet, and one whose note was deleted a moment ago and may still be restored.
 */
export async function findUnusedMedia(now = Date.now()): Promise<UnusedMedia> {
  const used = new Set<string>();
  await db.notes.each((note) => {
    const image = note.fields[CardField.Image];
    if (image && (note.deletedAt === null || note.deletedAt > now - DAY_MS)) used.add(image);
  });
  const ids: string[] = [];
  let bytes = 0;
  await db.media.each((media) => {
    if (used.has(media.id) || media.createdAt > now - DAY_MS) return;
    // Already deleted elsewhere and without a file here: nothing left to free.
    if (media.deletedAt !== null && !media.blob) return;
    ids.push(media.id);
    bytes += media.blob?.size ?? 0;
  });
  return { ids, bytes };
}

/**
 * Deletes unused images on this device, then asks the server to drop their stored files.
 * The deletions sync like any other change. Returns how many images were removed.
 */
export async function removeUnusedMedia(): Promise<number> {
  const now = Date.now();
  const { ids } = await findUnusedMedia(now);
  await db.transaction("rw", db.media, async () => {
    for (const media of await db.media.bulkGet(ids)) {
      if (!media) continue;
      // Dexie removes a property that is updated to undefined, which frees the file.
      await db.media.update(media.id, {
        blob: undefined,
        ...(media.deletedAt === null && { deletedAt: now, updatedAt: now }),
      });
    }
  });
  try {
    await syncNow();
    await apiRequest<MediaCleanupResponse>("/media/cleanup", { method: "POST" });
  } catch {
    // Signed out or offline: the deletions sync later and the next cleanup frees the server copies.
  }
  return ids.length;
}
