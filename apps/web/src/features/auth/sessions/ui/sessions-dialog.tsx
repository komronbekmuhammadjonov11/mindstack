import type { SessionInfo } from "@flashcard/shared";
import { Laptop, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { sessionApi } from "@/entities/session";
import { errorMessage } from "@/shared/api";
import { formatRelative } from "@/shared/lib/relative-time";
import { Button } from "@/shared/ui/button";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";
import { describeAgent } from "../lib/describe-agent";

interface SessionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Devices signed in to this account, with a way to sign out the others. */
export function SessionsDialog({ open, onOpenChange }: SessionsDialogProps) {
  const { t, i18n } = useTranslation();
  const [sessions, setSessions] = useState<SessionInfo[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    sessionApi
      .sessions()
      .then(setSessions)
      .catch((error: unknown) => {
        toast.error(errorMessage(error, t));
        onOpenChange(false);
      });
  }, [t, onOpenChange]);

  async function run(action: () => Promise<void>, removed: (session: SessionInfo) => boolean) {
    setBusy(true);
    try {
      await action();
      setSessions((list) => list?.filter((session) => !removed(session)) ?? null);
      toast.success(t("sessions.signedOut"));
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  }

  const now = Date.now();
  const others = sessions?.filter((session) => !session.current).length ?? 0;

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("sessions.title")}
      description={t("sessions.description")}
    >
      <div className="grid gap-3">
        {sessions === null ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t("sessions.loading")}</p>
        ) : (
          <ul className="grid gap-2">
            {sessions.map((session) => {
              const agent = describeAgent(session.userAgent);
              const Icon = agent.mobile ? Smartphone : Laptop;
              const name =
                [agent.browser, agent.os].filter(Boolean).join(" · ") || t("sessions.unknown");
              return (
                <li
                  key={session.id}
                  className="flex items-center gap-3 rounded-2xl border bg-card px-3 py-2.5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <Icon className="size-5" />
                  </span>
                  <div className="grid min-w-0 flex-1">
                    <span className="truncate font-medium">{name}</span>
                    <span className="truncate text-sm text-muted-foreground">
                      {session.current
                        ? t("sessions.current")
                        : t("sessions.lastUsed", {
                            time: formatRelative(
                              Date.parse(session.lastUsedAt),
                              i18n.language,
                              now,
                            ),
                          })}
                    </span>
                  </div>
                  {!session.current && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void run(
                          () => sessionApi.revokeSession(session.id),
                          (item) => item.id === session.id,
                        )
                      }
                    >
                      {t("sessions.signOut")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {others > 1 && (
          <Button
            variant="outline"
            className="h-11 rounded-full text-destructive hover:text-destructive"
            disabled={busy}
            onClick={() =>
              void run(
                () => sessionApi.revokeOtherSessions(),
                (item) => !item.current,
              )
            }
          >
            {t("sessions.signOutOthers")}
          </Button>
        )}
        <p className="text-xs text-muted-foreground">{t("sessions.note")}</p>
      </div>
    </ResponsiveDialog>
  );
}
