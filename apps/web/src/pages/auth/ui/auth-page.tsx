import { Link, useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PasswordAuthForm } from "@/features/auth/by-password";
import { ProviderButtons } from "@/features/auth/by-provider";
import { cn } from "@/shared/lib/utils";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";

export function AuthPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signIn" | "register">("signIn");
  const done = () => void navigate({ to: "/settings" });

  return (
    <>
      <TopBar
        start={
          <Link to="/settings" aria-label={t("common.close")} className={topBarIconClass}>
            <X />
          </Link>
        }
        title={t("auth.title")}
      />
      <PageContent className="grid max-w-md gap-6 pt-8">
        <div className="grid justify-items-center gap-3 text-center">
          <img src="/logo.svg" alt="" className="size-14 rounded-2xl shadow-lg shadow-primary/20" />
          <h1 className="text-2xl font-bold tracking-tight">
            {t(mode === "signIn" ? "auth.signInTitle" : "auth.registerTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t(mode === "signIn" ? "auth.signInText" : "auth.registerText")}
          </p>
        </div>

        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
          {(["signIn", "register"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                "h-10 rounded-full text-sm font-semibold text-muted-foreground transition-colors",
                mode === value && "bg-background text-foreground shadow-sm",
              )}
            >
              {t(value === "signIn" ? "auth.signIn" : "auth.register")}
            </button>
          ))}
        </div>

        <PasswordAuthForm key={mode} mode={mode} onDone={done} />

        {mode === "signIn" && (
          <Link
            to="/auth/recover"
            className="justify-self-center text-sm font-medium text-primary hover:underline"
          >
            {t("auth.forgot")}
          </Link>
        )}

        <ProviderButtons onDone={done} />
      </PageContent>
    </>
  );
}
