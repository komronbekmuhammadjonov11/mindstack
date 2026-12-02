import { createFileRoute } from "@tanstack/react-router";
import { EditNotePage } from "@/pages/note-editor";

export const Route = createFileRoute("/_focus/notes/$noteId")({
  component: function EditNoteRoute() {
    const { noteId } = Route.useParams();
    return <EditNotePage key={noteId} noteId={noteId} />;
  },
});
