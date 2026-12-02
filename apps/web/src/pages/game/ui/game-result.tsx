import { Link } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button, buttonVariants } from "@/shared/ui/button";

interface GameResultProps {
  deckId: string;
  title: string;
  stats: [label: string, value: string][];
  onRestart: () => void;
}

export function GameResult({ deckId, title, stats, onRestart }: GameResultProps) {
  const { t } = useTranslation();
  return (
    <main className="flex flex-1 items-center justify-center px-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="flex w-full max-w-sm flex-col items-center gap-5 text-center">
        <span className="flex size-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <Trophy className="size-8" />
        </span>
        <h1 className="text-xl font-semibold">{title}</h1>
        <dl className="grid w-full grid-flow-col gap-2">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-xl border bg-card px-2 py-3">
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
              <dt className="text-xs text-muted-foreground">{label}</dt>
            </div>
          ))}
        </dl>
        <div className="flex w-full flex-col gap-2">
          <Button variant="cta" className="h-12 text-base" onClick={onRestart}>
            {t("game.playAgain")}
          </Button>
          <Link
            to="/decks/$deckId"
            params={{ deckId }}
            className={buttonVariants({ variant: "ghost", className: "h-11" })}
          >
            {t("game.backToDeck")}
          </Link>
        </div>
      </div>
    </main>
  );
}
