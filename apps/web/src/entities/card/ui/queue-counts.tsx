import type { QueueCounts } from "@flashcard/srs";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/utils";

export type QueueKind = keyof QueueCounts;

// Fixed colours, as in other spaced-repetition apps: the meaning should not change with the theme.
const COLORS: Record<QueueKind, string> = {
  new: "text-sky-600 dark:text-sky-400",
  learning: "text-rose-600 dark:text-rose-400",
  review: "text-emerald-600 dark:text-emerald-400",
};

const ORDER: QueueKind[] = ["new", "learning", "review"];

interface QueueCountsViewProps {
  counts: QueueCounts;
  /** Underlines the kind of the card on screen. */
  active?: QueueKind;
  className?: string;
}

/** New, learning and review counts side by side. Zero counts are dimmed. */
export function QueueCountsView({ counts, active, className }: QueueCountsViewProps) {
  const { t } = useTranslation();

  return (
    <span className={cn("inline-flex items-center gap-2.5 font-medium tabular-nums", className)}>
      {ORDER.map((kind) => (
        <span
          key={kind}
          title={t(`queue.${kind}`)}
          className={cn(
            COLORS[kind],
            counts[kind] === 0 && "opacity-35",
            active === kind && "underline decoration-2 underline-offset-4",
          )}
        >
          <span className="sr-only">{t(`queue.${kind}`)}: </span>
          {counts[kind]}
        </span>
      ))}
    </span>
  );
}
