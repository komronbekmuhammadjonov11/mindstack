import { createFileRoute } from "@tanstack/react-router";
import { isStudyMode, type StudyMode } from "@/entities/card";
import { StudyPage } from "@/pages/study";

export const Route = createFileRoute("/study/$deckId")({
  validateSearch: (search: Record<string, unknown>): { mode?: StudyMode } =>
    isStudyMode(search.mode) && search.mode !== "normal" ? { mode: search.mode } : {},
  component: function StudyRoute() {
    const { deckId } = Route.useParams();
    const { mode } = Route.useSearch();
    return <StudyPage key={`${deckId}-${mode}`} deckId={deckId} mode={mode} />;
  },
});
