import { BuiltinNoteTypeId, DEFAULT_LOCALE, isLocale } from "@flashcard/shared";
import { createDeck } from "@/entities/deck";
import { insertNotes, type NoteDraft } from "@/entities/note";
import { cardOrdinals, getNoteType } from "@/entities/note-type";
import { escapeHtml } from "@/shared/lib/html";
import { SAMPLE_CONTENT } from "./sample-content";

/** Creates a small ready-to-study deck in the interface language. */
export async function addSampleDeck(language: string): Promise<string> {
  const content = SAMPLE_CONTENT[isLocale(language) ? language : DEFAULT_LOCALE];
  const deck = await createDeck({ name: content.deckName });
  const basic = getNoteType(BuiltinNoteTypeId.Basic);
  const cloze = getNoteType(BuiltinNoteTypeId.Cloze);
  if (!basic || !cloze) return deck.id;

  const draft = (
    noteTypeId: string,
    fields: Record<string, string>,
    ordinals: number[],
  ): NoteDraft => ({
    deckId: deck.id,
    noteTypeId,
    fields,
    tags: [],
    ordinals,
  });
  const drafts = content.pairs.map(([country, capital]) => {
    const fields = { Front: escapeHtml(country), Back: escapeHtml(capital) };
    return draft(basic.id, fields, cardOrdinals(basic, fields));
  });
  const clozeFields = { Text: escapeHtml(content.cloze), Extra: "" };
  drafts.push(draft(cloze.id, clozeFields, cardOrdinals(cloze, clozeFields)));

  await insertNotes(drafts);
  return deck.id;
}
