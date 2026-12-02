import { Link } from "@tanstack/react-router";
import { SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buttonVariants } from "@/shared/ui/button";

export function NotFound({ title }: { title: string }) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-6 py-16 text-center">
      <SearchX className="size-10 text-muted-foreground" />
      <h1 className="text-lg font-semibold">{title}</h1>
      <Link
        to="/decks"
        className={buttonVariants({ variant: "outline", className: "h-11 rounded-full px-5" })}
      >
        {t("common.toDecks")}
      </Link>
    </div>
  );
}
