import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ForgotPasswordForm } from "@/features/auth/by-email";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  return (
    <>
      <TopBar
        start={
          <Link to="/auth" aria-label={t("auth.signIn")} className={topBarIconClass}>
            <ArrowLeft />
          </Link>
        }
        title={t("auth.forgotTitle")}
      />
      <PageContent className="max-w-md pt-8">
        <ForgotPasswordForm />
      </PageContent>
    </>
  );
}
