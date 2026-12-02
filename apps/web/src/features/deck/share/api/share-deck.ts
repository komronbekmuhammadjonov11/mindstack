import {
  CardField,
  type Deck,
  MAX_SHARED_NOTES,
  type ShareDeckInput,
  type SharedNote,
  type ShareInfo,
} from "@flashcard/shared";
import { listCardsOfDecks } from "@/entities/card";
import { listDecks, subtreeIds } from "@/entities/deck";
import { getNotes, isReversed } from "@/entities/note";
import { apiRequest } from "@/shared/api";
import { syncNow } from "@/shared/sync";

export class NothingToShareError extends Error {}

/** The deck's notes, sub-decks included, in the order they were added. */
async function collectNotes(deckId: string): Promise<SharedNote[]> {
  const cards = await listCardsOfDecks(subtreeIds(await listDecks(), deckId));
  const notes = await getNotes([...new Set(cards.map((card) => card.noteId))]);
  return notes
    .sort((a, b) => a.createdAt - b.createdAt)
    .slice(0, MAX_SHARED_NOTES)
    .map((note) => ({
      front: note.fields[CardField.Front] ?? "",
      back: note.fields[CardField.Back] ?? "",
      description: note.fields[CardField.Description] ?? "",
      imageId: note.fields[CardField.Image] || null,
      reversed: isReversed(note.noteTypeId),
    }));
}

export const shareApi = {
  get: async (deckId: string) =>
    (await apiRequest<{ share: ShareInfo | null }>(`/shares/deck/${deckId}`)).share,

  /** Shares the deck as it is now, or refreshes the cards behind its existing link. */
  publish: async (deck: Deck): Promise<ShareInfo> => {
    const notes = await collectNotes(deck.id);
    if (notes.length === 0) throw new NothingToShareError();
    // Images must be in storage before the server can copy them for the link.
    await syncNow().catch(() => undefined);
    const body: ShareDeckInput = { deckId: deck.id, title: deck.name, notes };
    return apiRequest<ShareInfo>("/shares", { method: "PUT", body });
  },

  unpublish: (deckId: string) => apiRequest<void>(`/shares/deck/${deckId}`, { method: "DELETE" }),
};

export function shareUrl(slug: string): string {
  return `${location.origin}/shared/${slug}`;
}
