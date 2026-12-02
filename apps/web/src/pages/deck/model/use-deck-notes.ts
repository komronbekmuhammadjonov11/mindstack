import { CardField, CardState } from "@flashcard/shared";
import { useLiveQuery } from "dexie-react-hooks";
import type { QueueKind } from "@/entities/card";
import { listCardsOfDecks } from "@/entities/card";
import { getNotes } from "@/entities/note";

export interface DeckNoteRow {
  id: string;
  front: string;
  back: string;
  description: string;
  imageId: string | null;
  tags: string[];
  cardCount: number;
  /** Where the note's cards are overall: all new, all learned, or somewhere in between. */
  stage: QueueKind;
  /** Every card of the note is suspended. */
  suspended: boolean;
}

/** Notes with cards in this deck (not its sub-decks), newest first. */
export function useDeckNotes(deckId: string): DeckNoteRow[] | undefined {
  return useLiveQuery(async () => {
    const cards = await listCardsOfDecks([deckId]);
    const byNote = new Map<string, CardState[]>();
    // Notes with at least one card that is not suspended.
    const active = new Set<string>();
    for (const card of cards) {
      byNote.set(card.noteId, [...(byNote.get(card.noteId) ?? []), card.state]);
      if (!card.suspended) active.add(card.noteId);
    }
    const notes = await getNotes([...byNote.keys()]);
    return notes
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((note) => {
        const states = byNote.get(note.id) ?? [];
        let stage: QueueKind = "learning";
        if (states.every((state) => state === CardState.New)) stage = "new";
        else if (states.every((state) => state === CardState.Review)) stage = "review";
        return {
          id: note.id,
          front: note.fields[CardField.Front] ?? "",
          back: note.fields[CardField.Back] ?? "",
          description: note.fields[CardField.Description] ?? "",
          imageId: note.fields[CardField.Image] || null,
          tags: note.tags,
          cardCount: states.length,
          stage,
          suspended: !active.has(note.id),
        };
      });
  }, [deckId]);
}
