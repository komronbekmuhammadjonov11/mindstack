import { useLiveQuery } from "dexie-react-hooks";
import { listCardsOfDecks } from "@/entities/card";
import { getNotes } from "@/entities/note";
import { getNoteType, notePreview } from "@/entities/note-type";

export interface DeckNoteRow {
  id: string;
  primary: string;
  secondary: string;
  tags: string[];
  cardCount: number;
}

/** Notes with cards in this deck (not its sub-decks), newest first. */
export function useDeckNotes(deckId: string): DeckNoteRow[] | undefined {
  return useLiveQuery(async () => {
    const cards = await listCardsOfDecks([deckId]);
    const cardCount = new Map<string, number>();
    for (const card of cards) cardCount.set(card.noteId, (cardCount.get(card.noteId) ?? 0) + 1);
    const notes = await getNotes([...cardCount.keys()]);
    return notes
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((note) => {
        const noteType = getNoteType(note.noteTypeId);
        const preview = noteType
          ? notePreview(noteType, note.fields)
          : { primary: "", secondary: "" };
        return { id: note.id, ...preview, tags: note.tags, cardCount: cardCount.get(note.id) ?? 0 };
      });
  }, [deckId]);
}
