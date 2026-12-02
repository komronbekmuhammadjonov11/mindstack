/**
 * An image used in notes. The ID is the SHA-256 of the file, so the same file is stored once
 * however many notes use it, and every device agrees on its name.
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

/** Largest image file the server accepts. Images are shrunk on the device well below this. */
export const MAX_MEDIA_BYTES = 25 * 1024 * 1024;

export interface MediaUploadRequest {
  id: string;
  mime: string;
  size: number;
}

/** Either the file is already stored, or where and how to upload it. */
export type MediaUploadResponse =
  | { exists: true }
  | { exists: false; url: string; headers: Record<string, string> };

export interface MediaDownloadResponse {
  url: string;
}

/** How many stored files the server removed because no note uses them any more. */
export interface MediaCleanupResponse {
  removed: number;
}

export const MediaErrorCode = { NotConfigured: "media_not_configured" } as const;
