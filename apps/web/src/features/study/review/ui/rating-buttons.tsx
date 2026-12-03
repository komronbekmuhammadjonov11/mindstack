import { type Card, RATINGS, Rating } from "@flashcard/shared";
import { describeInterval, type Scheduler } from "@flashcard/srs";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/utils";

const STYLE: Record<Rating, string> = {
  [Rating.Again]: "text-rose-700 dark:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20",
  [Rating.Hard]: "text-amber-700 dark:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20",
  [Rating.Good]: "text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20",
  [Rating.Easy]: "text-sky-700 dark:text-sky-300 bg-sky-500/10 hover:bg-sky-500/20",
};

const LABEL_KEY = {
  [Rating.Again]: "review.again",
  [Rating.Hard]: "review.hard",
  [Rating.Good]: "review.good",
  [Rating.Easy]: "review.easy",
} as const;

interface RatingButtonsProps {
  card: Card;
  scheduler: Scheduler;
  /** When the card was shown; intervals are previewed from this moment. */
  shownAt: number;
  disabled?: boolean;
  onRate: (rating: Rating) => void;
}

/** The four answer buttons, each with the interval it would schedule. Keys 1–4 match them. */
export function RatingButtons({ card, scheduler, shownAt, disabled, onRate }: RatingButtonsProps) {
  const { t } = useTranslation();
  const preview = scheduler.preview(card, shownAt);

  return (
    <div className="grid animate-in grid-cols-4 gap-2 duration-200 fade-in-0 slide-in-from-bottom-1">
      {RATINGS.map((rating, index) => {
        const { value, unit } = describeInterval(shownAt, preview[rating].due);
        return (
          <button
            key={rating}
            type="button"
            disabled={disabled}
            onClick={() => onRate(rating)}
            aria-keyshortcuts={String(index + 1)}
            className={cn(
              "flex h-16 flex-col items-center justify-center gap-0.5 rounded-2xl text-sm font-bold outline-none transition-[background-color,scale] focus-visible:ring-3 focus-visible:ring-ring active:scale-95 disabled:opacity-50",
              STYLE[rating],
            )}
          >
            {t(LABEL_KEY[rating])}
            <span className="text-xs font-medium opacity-75">
              {t(`interval.${unit}`, { count: value })}
            </span>
          </button>
        );
      })}
    </div>
  );
}
