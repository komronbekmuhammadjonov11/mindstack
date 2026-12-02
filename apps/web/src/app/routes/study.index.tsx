import { createFileRoute } from "@tanstack/react-router";
import type { StudyMode } from "@/entities/card";
import { StudyPage } from "@/pages/study";

// See study.$deckId.tsx for why the modes are listed here.
const CUSTOM_MODES: readonly string[] = [
  "ahead",
  "forgotten",
  "extraNew",
  "practice",
] satisfies StudyMode[];

/** Studies every deck at once. */
export const Route = createFileRoute("/study/")({
  validateSearch: (search: Record<string, unknown>): { mode?: StudyMode } =>
    typeof search.mode === "string" && CUSTOM_MODES.includes(search.mode)
      ? { mode: search.mode as StudyMode }
      : {},
  component: function StudyAllRoute() {
    const { mode } = Route.useSearch();
    return <StudyPage key={mode ?? "normal"} deckId={null} mode={mode} />;
  },
});
