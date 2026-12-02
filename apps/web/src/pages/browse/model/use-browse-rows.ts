import { CardField, CardState, type Deck } from "@flashcard/shared";
import { useLiveQuery } from "dexie-react-hooks";
import { listLiveCards, type QueueKind } from "@/entities/card";
import { listDecks } from "@/entities/deck";
import { listLiveNotes } from "@/entities/note";

export interface BrowseRow {
  id: string;
  front: string;
  back: string;
  description: string;
  tags: string[];
  imageId: string | null;
  deckId: string;
  deckName: string;
  stage: QueueKind;
  suspended: boolean;
  createdAt: number;
  /** Earliest due time of the note's studied cards; Infinity for notes not studied yet. */
  due: number;
}

export interface BrowseData {
  rows: BrowseRow[];
  decks: Deck[];
  tags: string[];
}

/** Every note with its cards' combined state, for the card browser. */
export function useBrowseRows(): BrowseData | undefined {
  return useLiveQuery(async () => {
    const [notes, cards, decks] = await Promise.all([
      listLiveNotes(),
      listLiveCards(),
      listDecks(),
    ]);
    const deckNames = new Map(decks.map((deck) => [deck.id, deck.name]));
    const byNote = new Map<string, typeof cards>();
    for (const card of cards) byNote.set(card.noteId, [...(byNote.get(card.noteId) ?? []), card]);

    const tags = new Set<string>();
    const rows: BrowseRow[] = [];
    for (const note of notes) {
      const noteCards = byNote.get(note.id);
      const first = noteCards?.[0];
      if (!noteCards || !first) continue;
      for (const tag of note.tags) tags.add(tag);
      let stage: QueueKind = "learning";
      if (noteCards.every((card) => card.state === CardState.New)) stage = "new";
      else if (noteCards.every((card) => card.state === CardState.Review)) stage = "review";
      const studied = noteCards.filter((card) => card.state !== CardState.New);
      rows.push({
        id: note.id,
        front: note.fields[CardField.Front] ?? "",
        back: note.fields[CardField.Back] ?? "",
        description: note.fields[CardField.Description] ?? "",
        tags: note.tags,
        imageId: note.fields[CardField.Image] || null,
        deckId: first.deckId,
        deckName: deckNames.get(first.deckId) ?? "",
        stage,
        suspended: noteCards.every((card) => card.suspended),
        createdAt: note.createdAt,
        due: studied.length
          ? Math.min(...studied.map((card) => card.due))
          : Number.POSITIVE_INFINITY,
      });
    }
    return { rows, decks, tags: [...tags].sort((a, b) => a.localeCompare(b)) };
  });
}
