import { createFileRoute } from "@tanstack/react-router";
import { AddNotePage } from "@/pages/note-editor";

export const Route = createFileRoute("/_focus/decks/$deckId/add")({
  component: function AddNoteRoute() {
    const { deckId } = Route.useParams();
    return <AddNotePage key={deckId} deckId={deckId} />;
  },
});
