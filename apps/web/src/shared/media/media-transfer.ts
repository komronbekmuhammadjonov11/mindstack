import {
  type MediaDownloadResponse,
  MediaErrorCode,
  type MediaUploadResponse,
} from "@flashcard/shared";
import { ApiError, apiRequest } from "@/shared/api";
import { db, type StoredMedia } from "@/shared/db";

/**
 * Uploads an image file straight to storage with a signed URL. Returns false when the server
 * has no image storage set up (the image then stays on this device); throws on network errors.
 */
export async function uploadMedia(media: StoredMedia): Promise<boolean> {
  if (!media.blob) return true;
  let target: MediaUploadResponse;
  try {
    target = await apiRequest<MediaUploadResponse>("/media/upload-url", {
      method: "POST",
      body: { id: media.id, mime: media.mime, size: media.blob.size },
    });
  } catch (error) {
    if (error instanceof ApiError && error.code === MediaErrorCode.NotConfigured) return false;
    throw error;
  }
  if (!target.exists) {
    const response = await fetch(target.url, {
      method: "PUT",
      headers: target.headers,
      body: media.blob,
    });
    if (!response.ok) throw new ApiError(response.status, null);
  }
  await db.media.update(media.id, { uploadedAt: Date.now() });
  return true;
}

/** Fetches an image that was added on another device. Null when it cannot be had right now. */
export async function downloadMedia(id: string): Promise<Blob | null> {
  try {
    const { url } = await apiRequest<MediaDownloadResponse>(`/media/${id}/url`);
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    await db.media.update(id, { blob, uploadedAt: Date.now() });
    return blob;
  } catch {
    return null;
  }
}
