import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useMediaUrl } from "@/shared/media";
import type { CardSides } from "../lib/card-sides";
import { isAnswerCorrect } from "../lib/check-answer";

interface CardFaceProps {
  sides: CardSides;
  side: "front" | "back";
  /** What the learner typed before turning the card, compared with the answer on the back. */
  typed?: string;
}

/**
 * One side of a card. The front shows only the prompt. The back repeats the prompt small and
 * adds the answer, the picture and the description, which would give the answer away earlier.
 */
export function CardFace({ sides, side, typed }: CardFaceProps) {
  const { t } = useTranslation();
  const imageUrl = useMediaUrl(side === "back" ? sides.imageId : null);

  if (side === "front") {
    return (
      <p className="text-center text-3xl font-semibold whitespace-pre-wrap text-balance break-words sm:text-4xl">
        {sides.prompt}
      </p>
    );
  }

  return (
    <div className="flex w-full flex-col items-center gap-4 text-center">
      <p className="text-base font-medium whitespace-pre-wrap break-words text-muted-foreground">
        {sides.prompt}
      </p>
      <div className="h-px w-16 bg-border" />
      {typed?.trim() &&
        (isAnswerCorrect(typed, sides.answer) ? (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            <Check className="size-4" />
            {t("review.correct")}
          </p>
        ) : (
          <p className="grid gap-0.5">
            <span className="text-xs font-medium text-muted-foreground">
              {t("review.yourAnswer")}
            </span>
            <span className="text-xl font-medium whitespace-pre-wrap break-words text-rose-600 line-through decoration-2 dark:text-rose-400">
              {typed}
            </span>
          </p>
        ))}
      <p className="text-3xl font-semibold whitespace-pre-wrap text-balance break-words text-primary sm:text-4xl">
        {sides.answer}
      </p>
      {sides.imageId && (
        <div className="flex min-h-40 w-full items-center justify-center">
          {imageUrl && (
            <img
              src={imageUrl}
              alt=""
              className="max-h-56 max-w-full rounded-2xl object-contain sm:max-h-72"
            />
          )}
        </div>
      )}
      {sides.description && (
        <p className="max-w-md text-base whitespace-pre-wrap text-pretty break-words text-muted-foreground">
          {sides.description}
        </p>
      )}
    </div>
  );
}
