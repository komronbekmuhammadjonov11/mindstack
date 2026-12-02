import { createFileRoute } from "@tanstack/react-router";
import { DeckPage } from "@/pages/deck";

export const Route = createFileRoute("/_shell/decks/$deckId/")({
  component: function DeckRoute() {
    const { deckId } = Route.useParams();
    return <DeckPage key={deckId} deckId={deckId} />;
  },
});
