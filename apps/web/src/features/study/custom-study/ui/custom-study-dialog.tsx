import { studyDayStart } from "@flashcard/srs";
import { useNavigate } from "@tanstack/react-router";
import { CalendarClock, Dumbbell, type LucideIcon, RotateCcw, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type CustomStudyMode, customStudyCounts, useStudyData } from "@/entities/card";
import { subtreeIds, useDecks } from "@/entities/deck";
import { cn } from "@/shared/lib/utils";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";

const MODES: { mode: CustomStudyMode; icon: LucideIcon }[] = [
  { mode: "ahead", icon: CalendarClock },
  { mode: "forgotten", icon: RotateCcw },
  { mode: "extraNew", icon: Sparkles },
  { mode: "practice", icon: Dumbbell },
];

interface CustomStudyDialogProps {
  /** A deck (with its sub-decks), or null for all decks. */
  deckId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CustomStudyDialog({ deckId, open, onOpenChange }: CustomStudyDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const decks = useDecks();
  const now = Date.now();
  const data = useStudyData(studyDayStart(now));

  const deckIds = new Set(
    deckId && decks ? subtreeIds(decks, deckId) : (decks ?? []).map((deck) => deck.id),
  );
  const cards = data?.cards.filter((card) => deckIds.has(card.deckId)) ?? [];
  const cardIds = new Set(cards.map((card) => card.id));
  const counts = customStudyCounts(
    cards,
    data?.todayLogs.filter((log) => cardIds.has(log.cardId)) ?? [],
    now,
  );

  function start(mode: CustomStudyMode) {
    onOpenChange(false);
    if (deckId) void navigate({ to: "/study/$deckId", params: { deckId }, search: { mode } });
    else void navigate({ to: "/study", search: { mode } });
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("customStudy.title")}
      description={t("customStudy.description")}
    >
      <ul className="grid gap-2">
        {MODES.map(({ mode, icon: Icon }) => {
          const count = counts[mode];
          return (
            <li key={mode}>
              <button
                type="button"
                disabled={count === 0}
                onClick={() => start(mode)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl border bg-card p-3 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring",
                  "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-card",
                )}
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <Icon className="size-5" />
                </span>
                <span className="grid min-w-0 flex-1">
                  <span className="font-semibold">{t(`customStudy.${mode}.title`)}</span>
                  <span className="text-sm text-muted-foreground">
                    {t(`customStudy.${mode}.text`)}
                  </span>
                </span>
                <span className="text-sm font-semibold text-primary tabular-nums">{count}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </ResponsiveDialog>
  );
}
