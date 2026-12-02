import { Link, useNavigate } from "@tanstack/react-router";
import { FileArchive, Layers, Library, Plus, Search } from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDecks } from "@/entities/deck";
import { AddSampleDeckButton } from "@/features/deck/add-sample";
import { Button, buttonVariants } from "@/shared/ui/button";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";
import { DeckOverview } from "@/widgets/deck-overview";

// The dialog and drawer code is only needed on first open, so it is loaded separately.
const loadCreateDeck = () => import("@/features/deck/create");
const CreateDeckDialog = lazy(async () => ({ default: (await loadCreateDeck()).CreateDeckDialog }));

export function DecksPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const decks = useDecks();
  const [dialogOpen, setDialogOpen] = useState(false);
  // Start loading as soon as the button is touched, so the dialog is ready by the time it is pressed.
  const createButtonProps = {
    onClick: () => setDialogOpen(true),
    onPointerEnter: () => void loadCreateDeck(),
    onFocus: () => void loadCreateDeck(),
  };

  return (
    <>
      <TopBar
        title={t("decks.title")}
        end={
          <>
            <Link
              to="/browse"
              aria-label={t("browse.title")}
              title={t("browse.title")}
              className={topBarIconClass}
            >
              <Search />
            </Link>
            <button
              type="button"
              {...createButtonProps}
              aria-label={t("decks.new")}
              className={topBarIconClass}
            >
              <Plus />
            </button>
          </>
        }
      />
      <PageContent>
        {/* `undefined` = the database is still being read. That takes a few milliseconds, so render nothing. */}
        {decks?.length === 0 && (
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed px-6 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
              <Layers className="size-7" />
            </span>
            <div className="grid gap-1">
              <h2 className="text-lg font-semibold">{t("decks.emptyTitle")}</h2>
              <p className="max-w-xs text-sm text-muted-foreground">{t("decks.emptyText")}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button {...createButtonProps} variant="cta" className="h-11 px-5 text-base">
                <Plus />
                {t("decks.create")}
              </Button>
              <AddSampleDeckButton
                onAdded={(deckId) => void navigate({ to: "/decks/$deckId", params: { deckId } })}
              />
            </div>
          </div>
        )}

        {decks && decks.length > 0 && <DeckOverview />}

        {decks && (
          <div className="mt-4 grid gap-1">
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
        )}
      </PageContent>

      <Suspense>{dialogOpen && <CreateDeckDialog open onOpenChange={setDialogOpen} />}</Suspense>
    </>
  );
}
