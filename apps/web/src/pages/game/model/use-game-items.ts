import { useEffect, useState } from "react";
import { cardSides, listCardsOfDecks } from "@/entities/card";
import { listDecks, subtreeIds } from "@/entities/deck";
import { getNotes } from "@/entities/note";
import { sameText } from "../lib/shuffle";

export interface GameItem {
  id: string;
  prompt: string;
  answer: string;
}

export type GameItems =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "ready"; items: GameItem[] };

/**
 * The question and answer of every card in a deck and its sub-decks, for the games. Cards whose
 * text repeats another card's are left out, so a game never has two tiles that look the same.
 */
export function useGameItems(deckId: string): GameItems {
  const [state, setState] = useState<GameItems>({ status: "loading" });

  useEffect(() => {
    let active = true;
    void (async () => {
      const decks = await listDecks();
      if (!decks.some((deck) => deck.id === deckId)) {
        if (active) setState({ status: "missing" });
        return;
      }
      const cards = await listCardsOfDecks(subtreeIds(decks, deckId));
      const notes = new Map(
        (await getNotes([...new Set(cards.map((card) => card.noteId))])).map((note) => [
          note.id,
          note,
        ]),
      );
      const items: GameItem[] = [];
      for (const card of cards) {
        const note = notes.get(card.noteId);
        if (!note) continue;
        const { prompt, answer } = cardSides(note.fields, card.templateIndex);
        if (!prompt.trim() || !answer.trim()) continue;
        const repeats = items.some(
          (item) => sameText(item.prompt, prompt) || sameText(item.answer, answer),
        );
        if (!repeats) items.push({ id: card.id, prompt, answer });
      }
      if (active) setState({ status: "ready", items });
    })();
    return () => {
      active = false;
    };
  }, [deckId]);

  return state;
}
