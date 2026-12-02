import { Link, useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AnkiImportForm } from "@/features/note/import-anki";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";

export function ImportAnkiPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <>
      <TopBar
        start={
          <Link to="/decks" aria-label={t("common.close")} className={topBarIconClass}>
            <X />
          </Link>
        }
        title={t("ankiImport.title")}
      />
      <PageContent className="grid max-w-md gap-4">
        <p className="text-sm text-muted-foreground">{t("ankiImport.description")}</p>
        <AnkiImportForm onFinish={() => void navigate({ to: "/decks" })} />
      </PageContent>
    </>
  );
}
