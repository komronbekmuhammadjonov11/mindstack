import type { NoteType } from "./note-type-schema.js";

/**
 * Note types every user has. Their IDs are fixed so that all devices agree on them, and they are
 * defined in code rather than stored, so there is nothing to seed. Field names are internal
 * identifiers; the UI translates them.
 */
export const BuiltinNoteTypeId = {
  Basic: "00000000-0000-7000-8000-000000000101",
  BasicReversed: "00000000-0000-7000-8000-000000000102",
  Cloze: "00000000-0000-7000-8000-000000000103",
} as const;

const ANSWER_DIVIDER = '<hr class="answer-divider">';

const base = { createdAt: 0, updatedAt: 0, deletedAt: null, css: "" };

export const BUILTIN_NOTE_TYPES: readonly NoteType[] = [
  {
    ...base,
    id: BuiltinNoteTypeId.Basic,
    name: "Basic",
    kind: "standard",
    fields: ["Front", "Back"],
    templates: [
      { name: "Card 1", front: "{{Front}}", back: `{{FrontSide}}${ANSWER_DIVIDER}{{Back}}` },
    ],
  },
  {
    ...base,
    id: BuiltinNoteTypeId.BasicReversed,
    name: "Basic (and reversed card)",
    kind: "standard",
    fields: ["Front", "Back"],
    templates: [
      { name: "Card 1", front: "{{Front}}", back: `{{FrontSide}}${ANSWER_DIVIDER}{{Back}}` },
      { name: "Card 2", front: "{{Back}}", back: `{{FrontSide}}${ANSWER_DIVIDER}{{Front}}` },
    ],
  },
  {
    ...base,
    id: BuiltinNoteTypeId.Cloze,
    name: "Cloze",
    kind: "cloze",
    fields: ["Text", "Extra"],
    templates: [{ name: "Cloze", front: "{{cloze:Text}}", back: "{{cloze:Text}}<br>{{Extra}}" }],
  },
];
