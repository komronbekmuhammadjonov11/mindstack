import { createFileRoute } from "@tanstack/react-router";
import { StudyPage } from "@/pages/study";

export const Route = createFileRoute("/study/$deckId")({
  component: function StudyRoute() {
    const { deckId } = Route.useParams();
    return <StudyPage key={deckId} deckId={deckId} />;
  },
});
