import { createFileRoute } from "@tanstack/react-router";
import { StudyPage } from "@/pages/study";

/** Studies every deck at once. */
export const Route = createFileRoute("/study/")({
  component: () => <StudyPage deckId={null} />,
});
