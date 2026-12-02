import { SYNC_TABLES } from "@flashcard/shared";
import { db, type StoredMedia } from "@/shared/db";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Everything on this device as one JSON file: decks, deck options, notes, cards, review history
 * and images (base64). Works for guests too, as a manual backup.
 */
export async function exportData(): Promise<Blob> {
  const tables: Record<string, unknown[]> = {};
  for (const name of SYNC_TABLES) {
    if (name === "media") continue;
    tables[name] = await db.table(name).toArray();
  }
  const media = await db.media.toArray();
  tables.media = await Promise.all(
    media.map(async ({ blob, uploadedAt: _uploadedAt, ...record }: StoredMedia) => ({
      ...record,
      data: blob ? await blobToBase64(blob) : null,
    })),
  );
  const file = { app: "Mindstack", format: 1, exportedAt: new Date().toISOString(), tables };
  return new Blob([JSON.stringify(file)], { type: "application/json" });
}

/** Saves a blob through the browser's download. */
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
