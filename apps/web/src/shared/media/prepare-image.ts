/** Longest side after resizing. Enough for a phone screen at 2–3x density. */
const MAX_SIDE = 1600;
const QUALITY = 0.82;
/** Larger files are refused before decoding, to keep phones from running out of memory. */
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

export interface PreparedImage {
  blob: Blob;
  width: number;
  height: number;
}

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

/**
 * Shrinks and re-encodes an image so cards stay small to store and sync. Photos become WebP
 * (JPEG where the browser cannot encode WebP; PNG when there may be transparency). GIFs are
 * kept as they are so animations survive. Re-encoding also drops metadata such as GPS tags.
 */
export async function prepareImage(file: Blob): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file);
  try {
    if (file.type === "image/gif")
      return { blob: file, width: bitmap.width, height: bitmap.height };

    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, width, height);

    // Safari ignores "image/webp" and returns PNG, so check what came back.
    let blob = await toBlob(canvas, "image/webp");
    if (blob?.type !== "image/webp") {
      const mayBeTransparent = file.type === "image/png" || file.type === "image/svg+xml";
      blob = await toBlob(canvas, mayBeTransparent ? "image/png" : "image/jpeg");
    }
    if (!blob) throw new Error("Could not encode the image");
    return { blob, width, height };
  } finally {
    bitmap.close();
  }
}
