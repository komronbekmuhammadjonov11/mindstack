import { db, requestPersistentStorage } from "@/shared/db";
import { downloadMedia } from "./media-transfer";
import { MAX_IMAGE_BYTES, prepareImage } from "./prepare-image";

async function sha256Hex(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export class ImageTooLargeError extends Error {}

/** The image files in a file list, e.g. from a file input, a paste or a drop. */
export function imageFiles(list: FileList | null | undefined): File[] {
  return [...(list ?? [])].filter((file) => file.type.startsWith("image/"));
}

/** Prepares an image, stores it once per content hash and returns its media ID. */
export async function saveImage(file: Blob): Promise<string> {
  if (file.size > MAX_IMAGE_BYTES) throw new ImageTooLargeError();
  const { blob, width, height } = await prepareImage(file);
  const id = await sha256Hex(blob);
  const existing = await db.media.get(id);
  // A record removed as unused is brought back, with its file, and uploaded again.
  if (!existing || existing.deletedAt !== null || !existing.blob) {
    const now = Date.now();
    await db.media.put({
      id,
      mime: blob.type,
      size: blob.size,
      width,
      height,
      blob,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      deletedAt: null,
    });
    void requestPersistentStorage();
  }
  return id;
}

// Object URLs are created once per file and kept for the session, so a card shown again
// does not re-read IndexedDB and its image appears immediately.
const urls = new Map<string, Promise<string | null>>();

/**
 * A displayable URL for a media ID. Images added on another device are downloaded on first use
 * and kept locally from then on. Null when the file cannot be had right now (offline, signed out).
 */
export function getMediaUrl(id: string): Promise<string | null> {
  let url = urls.get(id);
  if (!url) {
    url = (async () => {
      const blob = (await db.media.get(id))?.blob ?? (await downloadMedia(id));
      return blob ? URL.createObjectURL(blob) : null;
    })();
    urls.set(id, url);
    // Don't remember a miss: the next look may succeed once the device is online.
    void url.then((value) => value === null && urls.delete(id));
  }
  return url;
}

/** Releases every object URL, e.g. after the local data was cleared on sign-out. */
export function forgetMediaUrls(): void {
  for (const url of urls.values()) void url.then((value) => value && URL.revokeObjectURL(value));
  urls.clear();
}
