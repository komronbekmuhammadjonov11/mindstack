import { createFileRoute } from "@tanstack/react-router";
import { ImportPage } from "@/pages/import";

export const Route = createFileRoute("/_focus/decks/$deckId/import")({
  component: function ImportRoute() {
    const { deckId } = Route.useParams();
    return <ImportPage key={deckId} deckId={deckId} />;
  },
});
