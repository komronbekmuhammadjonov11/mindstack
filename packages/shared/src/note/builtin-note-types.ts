import type { NoteType } from "./note-type-schema.js";

/**
 * Every note is a simple card: front and back (required), plus an optional description, image
 * and tags. "Reversed" notes also produce a second card that asks back → front. The IDs are
 * fixed so all devices agree on them, and the types live in code, so nothing needs seeding.
 */
export const BuiltinNoteTypeId = {
  Basic: "00000000-0000-7000-8000-000000000101",
  BasicReversed: "00000000-0000-7000-8000-000000000102",
} as const;

/** A cloze type from early versions. Kept only so the local migration can recognise old notes. */
export const LEGACY_CLOZE_NOTE_TYPE_ID = "00000000-0000-7000-8000-000000000103";

/** Field names in `Note.fields`. All values are plain text; Image holds a media ID or "". */
export const CardField = {
  Front: "Front",
  Back: "Back",
  Description: "Description",
  Image: "Image",
} as const;
export type CardField = (typeof CardField)[keyof typeof CardField];

const FIELDS: string[] = [CardField.Front, CardField.Back, CardField.Description, CardField.Image];
const FORWARD = { name: "Card 1", front: "{{Front}}", back: "{{Back}}" };
const BACKWARD = { name: "Card 2", front: "{{Back}}", back: "{{Front}}" };
const base = {
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
  css: "",
  kind: "standard" as const,
  fields: FIELDS,
};

export const BUILTIN_NOTE_TYPES: readonly NoteType[] = [
  { ...base, id: BuiltinNoteTypeId.Basic, name: "Card", templates: [FORWARD] },
  {
    ...base,
    id: BuiltinNoteTypeId.BasicReversed,
    name: "Card (and reverse)",
    templates: [FORWARD, BACKWARD],
  },
];
