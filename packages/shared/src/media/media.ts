/**
 * An image or sound used in notes. The ID is the SHA-256 of the file, so the same file is
 * stored once however many notes use it, and every device agrees on its name.
 */
export interface MediaRecord {
  id: string;
  mime: string;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

/**
 * Note HTML refers to media as `media:<sha256>` instead of a URL, so it stays valid on every
 * device and offline. Each client turns these into something it can display.
 */
export const MEDIA_SCHEME = "media:";

export function mediaSrc(id: string): string {
  return `${MEDIA_SCHEME}${id}`;
}

/** The media ID in a `media:` src, or null for any other src. */
export function mediaIdFromSrc(src: string): string | null {
  const match = /^media:([a-f0-9]{64})$/.exec(src);
  return match?.[1] ?? null;
}

/** Matches every `media:<sha256>` reference in a string of HTML. */
export const MEDIA_REFERENCE = /media:([a-f0-9]{64})/g;
