import { createFileRoute } from "@tanstack/react-router";
import { isStudyMode, type StudyMode } from "@/entities/card";
import { StudyPage } from "@/pages/study";

/** Studies every deck at once. */
export const Route = createFileRoute("/study/")({
  validateSearch: (search: Record<string, unknown>): { mode?: StudyMode } =>
    isStudyMode(search.mode) && search.mode !== "normal" ? { mode: search.mode } : {},
  component: function StudyAllRoute() {
    const { mode } = Route.useSearch();
    return <StudyPage key={mode ?? "normal"} deckId={null} mode={mode} />;
  },
});
