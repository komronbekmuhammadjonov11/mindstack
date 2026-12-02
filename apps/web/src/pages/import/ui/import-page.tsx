import { Link, useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useDeck } from "@/entities/deck";
import { ImportForm } from "@/features/note/import-text";
import { NotFound } from "@/shared/ui/not-found";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";

export function ImportPage({ deckId }: { deckId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const deck = useDeck(deckId);

  if (deck === undefined) return <TopBar />;
  if (deck === null) return <NotFound title={t("deck.notFound")} />;

  return (
    <>
      <TopBar
        start={
          <Link
            to="/decks/$deckId"
            params={{ deckId }}
            aria-label={t("common.close")}
            className={topBarIconClass}
          >
            <X />
          </Link>
        }
        title={t("import.title")}
      />
      <PageContent>
        <p className="mb-5 text-sm text-muted-foreground">
          {t("import.description", { deck: deck.name })}
        </p>
        <ImportForm
          deckId={deckId}
          onImported={(count) => {
            toast.success(t("import.done", { count }));
            void navigate({ to: "/decks/$deckId", params: { deckId } });
          }}
        />
      </PageContent>
    </>
  );
}
