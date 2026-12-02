import { BuiltinNoteTypeId } from "@flashcard/shared";

/** Whether a note also has the reverse card (back → front). */
export function isReversed(noteTypeId: string): boolean {
  return noteTypeId === BuiltinNoteTypeId.BasicReversed;
}

export function noteTypeIdFor(reversed: boolean): string {
  return reversed ? BuiltinNoteTypeId.BasicReversed : BuiltinNoteTypeId.Basic;
}

/** Template indexes of a note's cards: 0 = front → back, 1 = back → front. */
export function cardOrdinals(noteTypeId: string): number[] {
  return isReversed(noteTypeId) ? [0, 1] : [0];
}
