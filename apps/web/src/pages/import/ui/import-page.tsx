import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useDeck } from "@/entities/deck";
import { ImportForm } from "@/features/import-notes";
import { NotFound } from "@/shared/ui/not-found";

export function ImportPage({ deckId }: { deckId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const deck = useDeck(deckId);

  if (deck === undefined) return null;
  if (deck === null) return <NotFound title={t("deck.notFound")} />;

  return (
    <>
      <header className="mb-6">
        <Link
          to="/decks/$deckId"
          params={{ deckId }}
          className="mb-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {deck.name}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{t("import.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("import.description")}</p>
      </header>
      <ImportForm
        deckId={deckId}
        onImported={(count) => {
          toast.success(t("import.done", { count }));
          void navigate({ to: "/decks/$deckId", params: { deckId } });
        }}
      />
    </>
  );
}
