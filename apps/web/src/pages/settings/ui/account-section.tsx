import { Link } from "@tanstack/react-router";
import {
  CloudCheck,
  CloudOff,
  LogOut,
  MailWarning,
  MonitorSmartphone,
  RefreshCw,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { sessionApi, useSession } from "@/entities/session";
import { useSignOut } from "@/features/auth/sign-out";
import { errorMessage } from "@/shared/api";
import { formatRelative } from "@/shared/lib/relative-time";
import { useNow } from "@/shared/lib/use-now";
import { cn } from "@/shared/lib/utils";
import { syncNow, useSyncStatus } from "@/shared/sync";
import { Button, buttonVariants } from "@/shared/ui/button";

const SessionsDialog = lazy(async () => ({
  default: (await import("@/features/auth/sessions")).SessionsDialog,
}));

/** Who is signed in, or an invitation to sign in so cards are kept on every device. */
export function AccountSection() {
  const { t } = useTranslation();
  const user = useSession((state) => state.user);
  const signOut = useSignOut();
  const [resending, setResending] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);

  if (!user) {
    return (
      <div className="grid gap-4">
        <div className="flex gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <CloudOff className="size-5" />
          </span>
          <div className="grid gap-0.5">
            <p className="font-semibold">{t("account.guestTitle")}</p>
            <p className="text-sm text-muted-foreground">{t("account.guestText")}</p>
          </div>
        </div>
        <Link
          to="/auth"
          className={buttonVariants({ variant: "cta", className: "h-12 text-base" })}
        >
          {t("account.signInCta")}
        </Link>
      </div>
    );
  }

  const name = user.displayName ?? user.email ?? t("account.unnamed");

  async function resend() {
    setResending(true);
    try {
      await sessionApi.resendVerification();
      toast.success(t("account.resent"));
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
          {[...name][0]?.toUpperCase()}
        </span>
        <div className="grid min-w-0">
          <p className="truncate font-semibold">{name}</p>
          {user.email && user.displayName && (
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          )}
        </div>
      </div>

      {user.email && !user.emailVerified && (
        <div className="flex items-center gap-3 rounded-2xl bg-amber-500/10 px-3 py-2.5 text-sm text-amber-800 dark:text-amber-200">
          <MailWarning className="size-4.5 shrink-0" />
          <span className="flex-1">{t("account.notVerified")}</span>
          <Button variant="ghost" size="sm" disabled={resending} onClick={() => void resend()}>
            {t("account.resend")}
          </Button>
        </div>
      )}

      <SyncRow />

      <Button variant="outline" className="h-11 rounded-full" onClick={() => setSessionsOpen(true)}>
        <MonitorSmartphone />
        {t("sessions.title")}
      </Button>
      <Suspense>{sessionsOpen && <SessionsDialog open onOpenChange={setSessionsOpen} />}</Suspense>

      <Button
        variant="outline"
        className="h-11 rounded-full"
        onClick={async () => {
          if (await signOut()) toast(t("account.signedOut"));
          else toast.error(t("account.signOutOffline"));
        }}
      >
        <LogOut />
        {t("account.signOut")}
      </Button>
    </div>
  );
}

/** Where syncing stands, with a button to sync right away. */
function SyncRow() {
  const { t, i18n } = useTranslation();
  const { phase, lastSyncedAt } = useSyncStatus();
  const now = useNow(30_000);

  let text: string;
  if (phase === "syncing") text = t("sync.syncing");
  else if (phase === "offline") text = t("sync.offline");
  else if (phase === "error") text = t("sync.error");
  else if (lastSyncedAt)
    text = t("sync.syncedAt", { time: formatRelative(lastSyncedAt, i18n.language, now) });
  else text = t("sync.notYet");

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-muted/60 px-3 py-2.5 text-sm">
      {phase === "offline" || phase === "error" ? (
        <CloudOff className="size-4.5 shrink-0 text-muted-foreground" />
      ) : (
        <CloudCheck className="size-4.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
      )}
      <span className="flex-1 text-muted-foreground">{text}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("sync.now")}
        title={t("sync.now")}
        disabled={phase === "syncing"}
        onClick={() => {
          syncNow().catch((error: unknown) => toast.error(errorMessage(error, t)));
        }}
      >
        <RefreshCw className={cn(phase === "syncing" && "animate-spin")} />
      </Button>
    </div>
  );
}
