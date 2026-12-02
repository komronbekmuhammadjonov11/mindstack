import { Link } from "@tanstack/react-router";
import { CircleCheck, CircleX, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { sessionApi, setUser, useSession } from "@/entities/session";
import { buttonVariants } from "@/shared/ui/button";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar } from "@/shared/ui/top-bar";

export function VerifyEmailPage({ token }: { token: string }) {
  const { t } = useTranslation();
  const signedIn = useSession((state) => state.user !== null);
  const [status, setStatus] = useState<"verifying" | "verified" | "failed">(
    token ? "verifying" : "failed",
  );
  // Tokens are single-use; React's development double-run of effects must not spend it twice.
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    sessionApi
      .verifyEmail(token)
      .then(async () => {
        setStatus("verified");
        if (signedIn) setUser(await sessionApi.me());
      })
      .catch(() => setStatus("failed"));
  }, [token, signedIn]);

  return (
    <>
      <TopBar title={t("auth.verifyTitle")} />
      <PageContent className="flex max-w-md flex-col items-center gap-5 pt-16 text-center">
        {status === "verifying" && (
          <LoaderCircle className="size-12 animate-spin text-muted-foreground" />
        )}
        {status === "verified" && <CircleCheck className="size-12 text-emerald-500" />}
        {status === "failed" && <CircleX className="size-12 text-destructive" />}
        <p className="text-lg font-semibold">
          {t(
            status === "verifying"
              ? "auth.verifying"
              : status === "verified"
                ? "auth.verified"
                : "auth.verifyFailed",
          )}
        </p>
        {status !== "verifying" && (
          <Link
            to="/"
            className={buttonVariants({ variant: "cta", className: "h-12 px-8 text-base" })}
          >
            {t("auth.toApp")}
          </Link>
        )}
      </PageContent>
    </>
  );
}
