import type { Note } from "@flashcard/shared";
import { useLiveQuery } from "dexie-react-hooks";
import { getNote } from "../api/note-repository";

/** `undefined` while loading, `null` when the note does not exist or was deleted. */
export function useNote(id: string): Note | null | undefined {
  return useLiveQuery(async () => (await getNote(id)) ?? null, [id]);
}
