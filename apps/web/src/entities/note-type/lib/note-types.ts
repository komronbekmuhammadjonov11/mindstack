import { BUILTIN_NOTE_TYPES, BuiltinNoteTypeId, type NoteType } from "@flashcard/shared";

/** Only built-in note types exist for now; custom ones will be read from the database. */
export function getNoteType(id: string): NoteType | undefined {
  return BUILTIN_NOTE_TYPES.find((type) => type.id === id);
}

export function listNoteTypes(): readonly NoteType[] {
  return BUILTIN_NOTE_TYPES;
}

const NAME_KEYS = {
  [BuiltinNoteTypeId.Basic]: "noteType.basic",
  [BuiltinNoteTypeId.BasicReversed]: "noteType.basicReversed",
  [BuiltinNoteTypeId.Cloze]: "noteType.cloze",
} as const;

const FIELD_KEYS = {
  Front: "noteType.field.front",
  Back: "noteType.field.back",
  Text: "noteType.field.text",
  Extra: "noteType.field.extra",
} as const;

/** The translation key for a built-in note type's name, if it has one. */
export function noteTypeNameKey(id: string) {
  return NAME_KEYS[id as keyof typeof NAME_KEYS];
}

/** The translation key for a built-in field name, if it has one. */
export function fieldNameKey(name: string) {
  return FIELD_KEYS[name as keyof typeof FIELD_KEYS];
}
