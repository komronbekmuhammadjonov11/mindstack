import { Link } from "@tanstack/react-router";
import { Shapes, X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useDeck } from "@/entities/deck";
import { buttonVariants } from "@/shared/ui/button";
import { NotFound } from "@/shared/ui/not-found";
import { ProgressBar } from "@/shared/ui/progress-bar";
import type { GameItems } from "../model/use-game-items";

interface GameLayoutProps {
  deckId: string;
  title: string;
  /** 0–1, or null to hide the bar. */
  progress: number | null;
  /** Shown next to the bar, e.g. a timer. */
  aside?: ReactNode;
  children: ReactNode;
}

/** Full-screen frame for a game, like a study session: close, progress, deck name. */
export function GameLayout({ deckId, title, progress, aside, children }: GameLayoutProps) {
  const { t } = useTranslation();
  const deck = useDeck(deckId);
  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="mx-auto flex w-full max-w-2xl items-center gap-3 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-1">
        <Link
          to="/decks/$deckId"
          params={{ deckId }}
          aria-label={t("review.close")}
          className={buttonVariants({ variant: "ghost", size: "icon", className: "size-11" })}
        >
          <X className="size-5" />
        </Link>
        <div className="grid min-w-0 flex-1 gap-1">
          {progress !== null && (
            <ProgressBar value={progress} label={t("review.progress")} className="h-2.5" />
          )}
          <p className="truncate text-center text-xs font-medium text-muted-foreground">
            {[deck?.name, title].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex min-w-11 justify-center text-sm font-semibold tabular-nums">
          {aside}
        </div>
      </header>
      {children}
    </div>
  );
}

/** Loading, a missing deck, or too few cards to play; null once the game can start. */
export function GameGate({
  state,
  minimum,
  deckId,
}: {
  state: GameItems;
  minimum: number;
  deckId: string;
}) {
  const { t } = useTranslation();
  if (state.status === "loading") return <main className="flex-1" />;
  if (state.status === "missing") return <NotFound title={t("deck.notFound")} />;
  if (state.items.length >= minimum) return null;
  return (
    <main className="flex flex-1 items-center justify-center px-6">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <Shapes className="size-7" />
        </span>
        <p className="text-muted-foreground">{t("game.notEnough", { count: minimum })}</p>
        <Link
          to="/decks/$deckId/add"
          params={{ deckId }}
          className={buttonVariants({ variant: "cta", className: "h-11 px-5" })}
        >
          {t("deck.addCard")}
        </Link>
      </div>
    </main>
  );
}
