import { RATINGS, Rating } from "@flashcard/shared";
import { Volume2 } from "lucide-react";
import { type FormEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { CardFace, QueueCountsView } from "@/entities/card";
import { RatingButtons } from "@/features/study/review";
import { canSpeak, speak, stopSpeaking } from "@/shared/lib/speech";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import type { CurrentCard } from "../model/use-review-session";

/** How far a card must be dragged sideways to count as an answer. */
const SWIPE_THRESHOLD = 96;

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

interface ReviewCardProps {
  current: CurrentCard;
  onRate: (rating: Rating) => void;
  /** Practice mode: two buttons ("Again", "I knew it") and no intervals, since nothing is scheduled. */
  practice?: boolean;
}

/**
 * One card: tap or Space shows the answer, then 1–4 (or Space for Good) answer it. On touch
 * screens the answer can also be swiped: right for Good, left for Again. Mounted once per card,
 * so every card starts on its front.
 */
export function ReviewCard({ current, onRate, practice = false }: ReviewCardProps) {
  const { t } = useTranslation();
  const [revealed, setRevealed] = useState(false);
  const [dragX, setDragX] = useState(0);
  const dragStart = useRef<number | null>(null);
  const [typed, setTyped] = useState("");

  // The reverse card asks with the back, so its prompt is in the back's language.
  const { deck, sides, card } = current;
  const reversed = card.templateIndex === 1;
  const promptLang = (reversed ? deck?.backLang : deck?.frontLang) ?? null;
  const answerLang = (reversed ? deck?.frontLang : deck?.backLang) ?? null;
  const speakLang = revealed ? answerLang : promptLang;
  const speakText = revealed ? sides.answer : sides.prompt;
  const speakable = canSpeak() && speakLang !== null && speakText.trim() !== "";

  function readAloud() {
    if (speakable && speakLang) speak(speakText, speakLang);
  }

  // Reads the prompt when the card appears and the answer when it is shown.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per side
  useEffect(() => {
    if (deck?.autoSpeak) readAloud();
  }, [revealed]);
  useEffect(() => stopSpeaking, []);

  const typeAnswer = deck?.typeAnswer ?? false;
  function check(event: FormEvent) {
    event.preventDefault();
    setRevealed(true);
  }

  function rate(rating: Rating) {
    navigator.vibrate?.(8);
    onRate(rating);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (revealed) rate(Rating.Good);
        else setRevealed(true);
        return;
      }
      if (event.key.toLowerCase() === "r") {
        readAloud();
        return;
      }
      const index = Number(event.key) - 1;
      // In practice there are only two answers: 1 is "Again", anything else "I knew it".
      const rating = practice && index >= 1 && index <= 3 ? Rating.Good : RATINGS[index];
      if (revealed && rating) rate(rating);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function onPointerDown(event: PointerEvent) {
    if (!revealed || event.pointerType === "mouse") return;
    dragStart.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: PointerEvent) {
    if (dragStart.current !== null) setDragX(event.clientX - dragStart.current);
  }
  function onPointerEnd() {
    if (dragStart.current === null) return;
    dragStart.current = null;
    if (dragX > SWIPE_THRESHOLD) rate(Rating.Good);
    else if (dragX < -SWIPE_THRESHOLD) rate(Rating.Again);
    else setDragX(0);
  }

  const swipe = Math.max(-1, Math.min(1, dragX / SWIPE_THRESHOLD));
  const face =
    "flex min-h-[22rem] w-full items-center justify-center rounded-3xl border bg-card p-6 shadow-lg shadow-black/5 [backface-visibility:hidden] [grid-area:1/1] sm:min-h-[26rem] sm:p-10";

  return (
    <>
      <div className="flex justify-center pb-1">
        <QueueCountsView counts={current.counts} active={current.kind} className="text-sm" />
      </div>

      <main className="flex flex-1 overflow-y-auto px-5">
        <div className="relative m-auto w-full max-w-xl py-6 [perspective:1600px]">
          {/* The cards waiting underneath, so the session feels like a physical deck. */}
          <div
            aria-hidden
            className="absolute inset-x-3 top-4 bottom-8 -rotate-2 rounded-3xl border bg-card/70"
          />
          <div
            aria-hidden
            className="absolute inset-x-2 top-5 bottom-7 rotate-[1.5deg] rounded-3xl border bg-card/80"
          />
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            className={cn(
              // Each new card rises into place; the key on ReviewCard remounts it per card.
              "relative animate-in touch-pan-y duration-300 ease-out fade-in-0 slide-in-from-bottom-2",
              dragStart.current === null && "transition-transform duration-200",
            )}
            style={{
              transform: dragX ? `translateX(${dragX}px) rotate(${dragX / 30}deg)` : undefined,
            }}
          >
            <div
              className={cn(
                "grid transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none",
                revealed && "[transform:rotateY(180deg)]",
              )}
            >
              <button
                type="button"
                onClick={() => setRevealed(true)}
                aria-hidden={revealed}
                tabIndex={revealed ? -1 : 0}
                aria-label={t("review.showAnswer")}
                className={cn(
                  face,
                  "cursor-pointer text-left outline-none focus-visible:ring-3 focus-visible:ring-ring",
                )}
              >
                <CardFace sides={sides} side="front" />
              </button>
              <section
                aria-hidden={!revealed}
                aria-live="polite"
                className={cn(face, "[transform:rotateY(180deg)]")}
              >
                {revealed && (
                  <CardFace sides={sides} side="back" typed={typeAnswer ? typed : undefined} />
                )}
              </section>
            </div>
            {speakable && (
              <button
                type="button"
                onClick={readAloud}
                // A tap on the speaker must not start a swipe.
                onPointerDown={(event) => event.stopPropagation()}
                aria-label={t("review.speak")}
                aria-keyshortcuts="R"
                title={`${t("review.speak")} (R)`}
                className="absolute right-3 bottom-3 grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Volume2 className="size-5" />
              </button>
            )}
            {swipe !== 0 && (
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute top-4 rounded-lg px-3 py-1 text-sm font-semibold",
                  swipe > 0
                    ? "left-4 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "right-4 bg-rose-500/15 text-rose-700 dark:text-rose-300",
                )}
                style={{ opacity: Math.abs(swipe) }}
              >
                {t(swipe > 0 ? "review.good" : "review.again")}
              </span>
            )}
          </div>
        </div>
      </main>

      <footer className="px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-xl">
          {revealed ? (
            practice ? (
              <div className="grid animate-in grid-cols-2 gap-2 duration-200 fade-in-0 slide-in-from-bottom-1">
                <button
                  type="button"
                  onClick={() => rate(Rating.Again)}
                  aria-keyshortcuts="1"
                  className="h-16 rounded-2xl bg-rose-500/10 text-base font-bold text-rose-700 transition-[background-color,scale] hover:bg-rose-500/20 active:scale-95 dark:text-rose-300"
                >
                  {t("review.again")}
                </button>
                <button
                  type="button"
                  onClick={() => rate(Rating.Good)}
                  aria-keyshortcuts="Space"
                  className="h-16 rounded-2xl bg-emerald-500/10 text-base font-bold text-emerald-700 transition-[background-color,scale] hover:bg-emerald-500/20 active:scale-95 dark:text-emerald-300"
                >
                  {t("review.knewIt")}
                </button>
              </div>
            ) : (
              <RatingButtons
                card={current.card}
                scheduler={current.scheduler}
                shownAt={current.shownAt}
                onRate={rate}
              />
            )
          ) : typeAnswer ? (
            <form onSubmit={check} className="flex gap-2">
              <Input
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                placeholder={t("review.typePlaceholder")}
                aria-label={t("review.typePlaceholder")}
                autoFocus
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                className="h-14 flex-1 rounded-2xl px-4 text-base"
              />
              <Button
                type="submit"
                variant="cta"
                className="h-14 px-6 text-base font-bold tracking-wide uppercase"
              >
                {t("review.check")}
              </Button>
            </form>
          ) : (
            <Button
              variant="cta"
              onClick={() => setRevealed(true)}
              className="h-14 w-full text-base font-bold tracking-wide uppercase"
              aria-keyshortcuts="Space"
            >
              {t("review.showAnswer")}
            </Button>
          )}
        </div>
      </footer>
    </>
  );
}
