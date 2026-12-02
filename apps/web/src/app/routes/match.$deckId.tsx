import { createFileRoute } from "@tanstack/react-router";
import { MatchPage } from "@/pages/game";

export const Route = createFileRoute("/match/$deckId")({
  component: function MatchRoute() {
    const { deckId } = Route.useParams();
    return <MatchPage key={deckId} deckId={deckId} />;
  },
});
