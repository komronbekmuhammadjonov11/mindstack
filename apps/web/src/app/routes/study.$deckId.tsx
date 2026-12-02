import { createFileRoute } from "@tanstack/react-router";
import type { StudyMode } from "@/entities/card";
import { StudyPage } from "@/pages/study";

// Route definitions load with the app's first script, so this checks the mode against a literal
// list instead of importing the card entity (which would pull the database layer in with it).
const CUSTOM_MODES: readonly string[] = [
  "ahead",
  "forgotten",
  "extraNew",
  "practice",
] satisfies StudyMode[];

export const Route = createFileRoute("/study/$deckId")({
  validateSearch: (search: Record<string, unknown>): { mode?: StudyMode } =>
    typeof search.mode === "string" && CUSTOM_MODES.includes(search.mode)
      ? { mode: search.mode as StudyMode }
      : {},
  component: function StudyRoute() {
    const { deckId } = Route.useParams();
    const { mode } = Route.useSearch();
    return <StudyPage key={`${deckId}-${mode}`} deckId={deckId} mode={mode} />;
  },
});
