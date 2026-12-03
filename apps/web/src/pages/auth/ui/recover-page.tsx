import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RecoverForm } from "@/features/auth/by-password";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";

export function RecoverPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <>
      <TopBar
        start={
          <Link to="/auth" aria-label={t("auth.signIn")} className={topBarIconClass}>
            <ArrowLeft />
          </Link>
        }
        title={t("recovery.recoverTitle")}
      />
      <PageContent className="max-w-md pt-8">
        <RecoverForm onDone={() => void navigate({ to: "/settings" })} />
      </PageContent>
    </>
  );
}
