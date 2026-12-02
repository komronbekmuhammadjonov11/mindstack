import { createFileRoute } from "@tanstack/react-router";
import { TestPage } from "@/pages/game";

export const Route = createFileRoute("/test/$deckId")({
  component: function TestRoute() {
    const { deckId } = Route.useParams();
    return <TestPage key={deckId} deckId={deckId} />;
  },
});
