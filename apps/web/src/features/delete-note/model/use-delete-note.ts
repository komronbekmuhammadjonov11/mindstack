import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { deleteNote, restoreNote } from "@/entities/note";

/** Deletes a note and its cards right away, with an undo in a toast. */
export function useDeleteNote() {
  const { t } = useTranslation();

  return async (noteId: string) => {
    const at = await deleteNote(noteId);
    toast(t("notes.deleted"), {
      action: { label: t("common.undo"), onClick: () => void restoreNote(at) },
    });
  };
}
