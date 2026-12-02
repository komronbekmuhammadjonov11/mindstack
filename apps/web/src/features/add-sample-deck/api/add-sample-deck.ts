import { CardField, DEFAULT_LOCALE, isLocale } from "@flashcard/shared";
import { createDeck } from "@/entities/deck";
import { insertNotes, noteTypeIdFor } from "@/entities/note";
import { SAMPLE_CONTENT } from "./sample-content";

/** Creates a small ready-to-study deck in the interface language. */
export async function addSampleDeck(language: string): Promise<string> {
  const content = SAMPLE_CONTENT[isLocale(language) ? language : DEFAULT_LOCALE];
  const deck = await createDeck({ name: content.deckName });
  await insertNotes(
    content.pairs.map(([country, capital]) => ({
      deckId: deck.id,
      noteTypeId: noteTypeIdFor(false),
      fields: {
        [CardField.Front]: country,
        [CardField.Back]: capital,
        [CardField.Description]: "",
        [CardField.Image]: "",
      },
      tags: [],
    })),
  );
  return deck.id;
}
