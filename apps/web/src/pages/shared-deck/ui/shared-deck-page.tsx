import type { SharedDeck } from "@flashcard/shared";
import { Link, useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { DeckAvatar } from "@/entities/deck";
import { CopySharedDeckButton, fetchSharedDeck } from "@/features/deck/copy-shared";
import { ApiError, errorMessage } from "@/shared/api";
import { NotFound } from "@/shared/ui/not-found";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";

const PREVIEW = 30;

type State =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error"; message: string }
  | { status: "ready"; deck: SharedDeck };

/** What a shared link opens: a preview of the deck and a button to copy it. */
export function SharedDeckPage({ slug }: { slug: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    fetchSharedDeck(slug)
      .then((deck) => setState({ status: "ready", deck }))
      .catch((error: unknown) =>
        setState(
          error instanceof ApiError && error.status === 404
            ? { status: "missing" }
            : { status: "error", message: errorMessage(error, t) },
        ),
      );
  }, [slug, t]);

  if (state.status === "missing") return <NotFound title={t("sharedDeck.notFound")} />;

  return (
    <>
      <TopBar
        start={
          <Link to="/decks" aria-label={t("common.close")} className={topBarIconClass}>
            <X />
          </Link>
        }
        title={t("sharedDeck.title")}
      />
      <PageContent className="grid gap-4">
        {state.status === "error" && (
          <p className="py-10 text-center text-muted-foreground">{state.message}</p>
        )}
        {state.status === "ready" && (
          <>
            <section className="grid gap-4 rounded-3xl border bg-card p-5 shadow-xs">
              <div className="flex items-center gap-4">
                <DeckAvatar name={state.deck.title} className="size-14 rounded-2xl text-2xl" />
                <div className="grid min-w-0 gap-0.5">
                  <h1 className="text-lg font-semibold break-words">{state.deck.title}</h1>
                  <p className="text-sm text-muted-foreground">
                    {[
                      t("sharedDeck.notes", { count: state.deck.notes.length }),
                      state.deck.author && t("sharedDeck.by", { name: state.deck.author }),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              <CopySharedDeckButton
                shared={state.deck}
                onCopied={(deckId) => void navigate({ to: "/decks/$deckId", params: { deckId } })}
              />
              <p className="text-xs text-muted-foreground">{t("sharedDeck.hint")}</p>
            </section>

            <ul className="grid divide-y rounded-3xl border bg-card shadow-xs">
              {state.deck.notes.slice(0, PREVIEW).map((note, index) => (
                // The list is fixed for the page's lifetime, so positions are stable keys.
                // biome-ignore lint/suspicious/noArrayIndexKey: notes have no ID and never reorder
                <li key={index} className="grid gap-0.5 px-4 py-3">
                  <span className="font-medium break-words">{note.front}</span>
                  <span className="text-sm break-words text-muted-foreground">{note.back}</span>
                </li>
              ))}
            </ul>
            {state.deck.notes.length > PREVIEW && (
              <p className="text-center text-sm text-muted-foreground">
                {t("sharedDeck.more", { count: state.deck.notes.length - PREVIEW })}
              </p>
            )}
          </>
        )}
      </PageContent>
    </>
  );
}
