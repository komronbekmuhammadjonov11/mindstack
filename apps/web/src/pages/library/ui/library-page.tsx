import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { StarterDeckList } from "@/features/deck/add-starter";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";

export function LibraryPage() {
  const { t } = useTranslation();
  return (
    <>
      <TopBar
        start={
          <Link to="/decks" aria-label={t("common.close")} className={topBarIconClass}>
            <X />
          </Link>
        }
        title={t("starterDecks.title")}
      />
      <PageContent className="grid gap-4">
        <p className="text-sm text-muted-foreground">{t("starterDecks.description")}</p>
        <StarterDeckList />
      </PageContent>
    </>
  );
}
