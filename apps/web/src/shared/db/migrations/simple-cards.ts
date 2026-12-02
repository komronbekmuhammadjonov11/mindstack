import { BuiltinNoteTypeId, LEGACY_CLOZE_NOTE_TYPE_ID } from "@flashcard/shared";
import type { Transaction } from "dexie";

/*
 * Database version 4: notes move from rich-text fields and three note types (basic, reversed,
 * cloze) to plain-text Front / Back / Description / Image. This file knows the old format on
 * purpose; it runs once per device and should not change afterwards.
 */

const CLOZE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;
const MEDIA = /media:([a-f0-9]{64})/;
const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#39": "'",
  nbsp: " ",
};

/** Old rich text → plain text, keeping line breaks between paragraphs and list items. */
function toText(html: string): string {
  return html
    .replace(/<(br|hr)\b[^>]*>/gi, "\n")
    .replace(/<\/(p|div|li)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name: string) => ENTITIES[name] ?? "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

function firstImage(...html: string[]): string {
  for (const part of html) {
    const match = MEDIA.exec(part);
    if (match?.[1]) return match[1];
  }
  return "";
}

interface OldNote {
  id: string;
  noteTypeId: string;
  fields: Record<string, string>;
  updatedAt: number;
}

interface OldCard {
  id: string;
  templateIndex: number;
  deletedAt: number | null;
  updatedAt: number;
}

export async function migrateToSimpleCards(tx: Transaction): Promise<void> {
  const now = Date.now();
  const notes = tx.table<OldNote, string>("notes");
  const cards = tx.table<OldCard, string>("cards");

  for (const note of await notes.toArray()) {
    const f = note.fields;
    if (note.noteTypeId === LEGACY_CLOZE_NOTE_TYPE_ID) {
      // "The capital is {{c1::Tashkent}}" → front "The capital is ____", back "Tashkent",
      // and the full sentence as the description.
      const text = f.Text ?? "";
      const answers = [...text.matchAll(CLOZE)].map((match) => toText(match[2] ?? ""));
      const sentence = toText(text.replace(CLOZE, (_, _n: string, answer: string) => answer));
      await notes.update(note.id, {
        noteTypeId: BuiltinNoteTypeId.Basic,
        fields: {
          Front: toText(text.replace(CLOZE, "____")),
          Back: answers.join(", "),
          Description: [sentence, toText(f.Extra ?? "")].filter(Boolean).join("\n"),
          Image: firstImage(text, f.Extra ?? ""),
        },
        updatedAt: now,
      });
      // A cloze note had one card per gap; it now has one card. Keep the first, retire the rest.
      const live = (await cards.where("noteId").equals(note.id).toArray())
        .filter((card) => card.deletedAt === null)
        .sort((a, b) => a.templateIndex - b.templateIndex);
      for (const [index, card] of live.entries()) {
        await cards.update(
          card.id,
          index === 0 ? { templateIndex: 0, updatedAt: now } : { deletedAt: now, updatedAt: now },
        );
      }
    } else {
      await notes.update(note.id, {
        fields: {
          Front: toText(f.Front ?? ""),
          Back: toText(f.Back ?? ""),
          Description: "",
          Image: firstImage(f.Front ?? "", f.Back ?? ""),
        },
        updatedAt: now,
      });
    }
  }
}
