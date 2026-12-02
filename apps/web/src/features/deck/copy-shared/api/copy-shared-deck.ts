import { CardField, type MediaDownloadResponse, type SharedDeck } from "@flashcard/shared";
import { createDeck } from "@/entities/deck";
import { insertNotes, noteTypeIdFor } from "@/entities/note";
import { apiRequest } from "@/shared/api";
import { saveImage } from "@/shared/media";

/** A shared deck as anyone with the link sees it; no account needed. */
export function fetchSharedDeck(slug: string): Promise<SharedDeck> {
  return apiRequest<SharedDeck>(`/shares/${slug}`, { auth: false });
}

/** Downloads a shared image and stores it like one added here. Null if it cannot be had. */
async function copyImage(slug: string, imageId: string): Promise<string | null> {
  try {
    const { url } = await apiRequest<MediaDownloadResponse>(`/shares/${slug}/media/${imageId}`, {
      auth: false,
    });
    const response = await fetch(url);
    if (!response.ok) return null;
    return await saveImage(await response.blob());
  } catch {
    return null;
  }
}

/**
 * Copies a shared deck into this collection as a new deck with new cards. The copy is the
 * user's own: later changes by the author do not reach it.
 */
export async function copySharedDeck(shared: SharedDeck): Promise<string> {
  const images = new Map<string, string | null>();
  for (const imageId of new Set(shared.notes.flatMap((note) => note.imageId ?? []))) {
    images.set(imageId, await copyImage(shared.slug, imageId));
  }
  const deck = await createDeck({ name: shared.title });
  await insertNotes(
    shared.notes.map((note) => ({
      deckId: deck.id,
      noteTypeId: noteTypeIdFor(note.reversed),
      fields: {
        [CardField.Front]: note.front,
        [CardField.Back]: note.back,
        [CardField.Description]: note.description,
        [CardField.Image]: (note.imageId && images.get(note.imageId)) || "",
      },
      tags: [],
    })),
  );
  return deck.id;
}
