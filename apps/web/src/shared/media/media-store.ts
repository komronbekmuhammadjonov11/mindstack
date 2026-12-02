import { db, requestPersistentStorage } from "@/shared/db";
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
  if (!(await db.media.get(id))) {
    const now = Date.now();
    await db.media.put({
      id,
      mime: blob.type,
      size: blob.size,
      width,
      height,
      blob,
      createdAt: now,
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

/** A displayable URL for a media ID, or null if the file is not on this device. */
export function getMediaUrl(id: string): Promise<string | null> {
  let url = urls.get(id);
  if (!url) {
    url = db.media.get(id).then((media) => (media ? URL.createObjectURL(media.blob) : null));
    urls.set(id, url);
  }
  return url;
}

/** Releases every object URL, e.g. after the local data was cleared on sign-out. */
export function forgetMediaUrls(): void {
  for (const url of urls.values()) void url.then((value) => value && URL.revokeObjectURL(value));
  urls.clear();
}
