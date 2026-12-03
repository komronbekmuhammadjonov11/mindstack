import { Link, useNavigate } from "@tanstack/react-router";
import { FileArchive, Library, Plus } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { AddSampleDeckButton } from "@/features/deck/add-sample";
import { Button, buttonVariants } from "@/shared/ui/button";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar } from "@/shared/ui/top-bar";

const loadCreateDeck = () => import("@/features/deck/create");
const CreateDeckDialog = lazy(async () => ({ default: (await loadCreateDeck()).CreateDeckDialog }));

/** First run: no decks yet. */
export function Welcome() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);

  return (
    <>
      <TopBar title="Mindstack" />
      <PageContent className="flex flex-col items-center gap-8 pt-12 text-center">
        {/* A small stack of cards, drawn with CSS so it costs nothing to load. */}
        <div aria-hidden className="relative h-40 w-32">
          <div className="absolute inset-0 -rotate-12 rounded-2xl border bg-card shadow-sm" />
          <div className="absolute inset-0 rotate-6 rounded-2xl border bg-card shadow-sm" />
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-[color-mix(in_oklch,var(--primary),black_20%)] shadow-lg shadow-primary/30">
            <img src="/logo.svg" alt="" className="size-16 rounded-2xl" />
          </div>
        </div>
        <div className="grid max-w-sm gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{t("learn.welcomeTitle")}</h1>
          <p className="text-muted-foreground">{t("learn.welcomeText")}</p>
        </div>
        <div className="grid w-full max-w-sm gap-3">
          <Button
            variant="cta"
            onClick={() => setCreating(true)}
            onPointerEnter={() => void loadCreateDeck()}
            className="h-14 text-base font-bold tracking-wide uppercase"
          >
            <Plus />
            {t("decks.create")}
          </Button>
          <AddSampleDeckButton
            onAdded={(deckId) => void navigate({ to: "/decks/$deckId", params: { deckId } })}
          />
          {/* Other ways to start: ready-made decks, or a collection brought over from Anki. */}
          <div className="grid gap-1">
            <Link
              to="/library"
              className={buttonVariants({
                variant: "ghost",
                className: "h-11 w-full rounded-full text-muted-foreground",
              })}
            >
              <Library />
              {t("starterDecks.entry")}
            </Link>
            <Link
              to="/import/anki"
              className={buttonVariants({
                variant: "ghost",
                className: "h-11 w-full rounded-full text-muted-foreground",
              })}
            >
              <FileArchive />
              {t("ankiImport.entry")}
            </Link>
          </div>
        </div>
      </PageContent>
      <Suspense>{creating && <CreateDeckDialog open onOpenChange={setCreating} />}</Suspense>
    </>
  );
}
