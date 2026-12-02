import { CardField, type Locale } from "@flashcard/shared";
import { createDeck, updateDeckOptions } from "@/entities/deck";
import { insertNotes, noteTypeIdFor } from "@/entities/note";
import type { StarterDeck } from "../model/starter-decks";

/** Copies a ready-made deck into the user's collection and returns the new deck's ID. */
export async function addStarterDeck(
  starter: StarterDeck,
  locale: Locale,
  name: string,
): Promise<string> {
  const deck = await createDeck({ name });
  await updateDeckOptions(deck.id, {
    frontLang: starter.frontLang,
    backLang: starter.backLang(locale),
  });
  await insertNotes(
    starter.cards(locale).map((card) => ({
      deckId: deck.id,
      noteTypeId: noteTypeIdFor(false),
      fields: {
        [CardField.Front]: card.front,
        [CardField.Back]: card.back,
        [CardField.Description]: card.description,
        [CardField.Image]: "",
      },
      tags: [],
    })),
  );
  return deck.id;
}
