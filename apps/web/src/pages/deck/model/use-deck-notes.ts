import { CardState } from "@flashcard/shared";
import { useLiveQuery } from "dexie-react-hooks";
import type { QueueKind } from "@/entities/card";
import { listCardsOfDecks } from "@/entities/card";
import { getNotes } from "@/entities/note";
import { getNoteType, notePreview } from "@/entities/note-type";

export interface DeckNoteRow {
  id: string;
  primary: string;
  secondary: string;
  tags: string[];
  cardCount: number;
  /** Where the note's cards are overall: all new, all learned, or somewhere in between. */
  stage: QueueKind;
}

/** Notes with cards in this deck (not its sub-decks), newest first. */
export function useDeckNotes(deckId: string): DeckNoteRow[] | undefined {
  return useLiveQuery(async () => {
    const cards = await listCardsOfDecks([deckId]);
    const byNote = new Map<string, CardState[]>();
    for (const card of cards)
      byNote.set(card.noteId, [...(byNote.get(card.noteId) ?? []), card.state]);
    const notes = await getNotes([...byNote.keys()]);
    return notes
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((note) => {
        const noteType = getNoteType(note.noteTypeId);
        const preview = noteType
          ? notePreview(noteType, note.fields)
          : { primary: "", secondary: "" };
        const states = byNote.get(note.id) ?? [];
        let stage: QueueKind = "learning";
        if (states.every((state) => state === CardState.New)) stage = "new";
        else if (states.every((state) => state === CardState.Review)) stage = "review";
        return { id: note.id, ...preview, tags: note.tags, cardCount: states.length, stage };
      });
  }, [deckId]);
}
