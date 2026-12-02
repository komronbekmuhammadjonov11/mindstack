import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ResetPasswordForm } from "@/features/auth-by-email";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar } from "@/shared/ui/top-bar";

export function ResetPasswordPage({ token }: { token: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <>
      <TopBar title={t("auth.resetTitle")} />
      <PageContent className="max-w-md pt-8">
        {token ? (
          <ResetPasswordForm token={token} onDone={() => void navigate({ to: "/auth" })} />
        ) : (
          <p className="text-center text-muted-foreground">{t("auth.missingToken")}</p>
        )}
      </PageContent>
    </>
  );
}
