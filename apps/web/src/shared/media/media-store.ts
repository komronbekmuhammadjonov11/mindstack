import { mediaIdFromSrc, mediaSrc } from "@flashcard/shared";
import { db, requestPersistentStorage } from "@/shared/db";
import { MAX_IMAGE_BYTES, prepareImage } from "./prepare-image";

async function sha256Hex(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export class ImageTooLargeError extends Error {}

/** Prepares an image, stores it once per content hash and returns the `media:` src for note HTML. */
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
  return mediaSrc(id);
}

// Object URLs are created once per file and kept for the session, so a card shown again
// does not re-read IndexedDB and its images appear immediately.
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

/** The URL to display for any img src: `media:` refs are resolved, other srcs pass through. */
export async function displaySrc(src: string): Promise<string | null> {
  const id = mediaIdFromSrc(src);
  return id ? getMediaUrl(id) : src;
}
