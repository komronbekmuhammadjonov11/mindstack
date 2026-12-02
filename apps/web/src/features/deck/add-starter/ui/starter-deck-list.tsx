import { DEFAULT_LOCALE, isLocale } from "@flashcard/shared";
import { Link } from "@tanstack/react-router";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { DeckAvatar } from "@/entities/deck";
import { Button, buttonVariants } from "@/shared/ui/button";
import { addStarterDeck } from "../api/add-starter-deck";
import { STARTER_DECKS, type StarterDeck } from "../model/starter-decks";

/** Ready-made decks for the interface language, each added with one tap. */
export function StarterDeckList() {
  const { t, i18n } = useTranslation();
  const locale = isLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE;
  const [busy, setBusy] = useState<string | null>(null);
  const [added, setAdded] = useState<Record<string, string>>({});

  async function add(starter: StarterDeck) {
    setBusy(starter.id);
    try {
      const deckId = await addStarterDeck(
        starter,
        locale,
        t(`starterDecks.items.${starter.id}.title`),
      );
      setAdded((map) => ({ ...map, [starter.id]: deckId }));
      toast.success(t("starterDecks.added"));
    } catch {
      toast.error(t("common.saveError"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <ul className="grid gap-3">
      {STARTER_DECKS.filter((starter) => starter.locales.includes(locale)).map((starter) => {
        const title = t(`starterDecks.items.${starter.id}.title`);
        const deckId = added[starter.id];
        return (
          <li key={starter.id} className="grid gap-3 rounded-3xl border bg-card p-4 shadow-xs">
            <div className="flex gap-3">
              <DeckAvatar name={title} className="size-12 shrink-0 rounded-2xl text-xl" />
              <div className="grid min-w-0 gap-0.5">
                <h2 className="font-semibold">{title}</h2>
                <p className="text-sm text-pretty text-muted-foreground">
                  {t(`starterDecks.items.${starter.id}.text`)}
                </p>
                <p className="text-xs font-medium text-muted-foreground">
                  {t("deck.cardCount", { count: starter.cards(locale).length })}
                </p>
              </div>
            </div>
            {deckId ? (
              <Link
                to="/decks/$deckId"
                params={{ deckId }}
                className={buttonVariants({ variant: "outline", className: "h-11 rounded-full" })}
              >
                <Check />
                {t("starterDecks.open")}
              </Link>
            ) : (
              <Button
                variant="cta"
                className="h-11"
                disabled={busy !== null}
                onClick={() => void add(starter)}
              >
                <Plus />
                {t("starterDecks.add")}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
