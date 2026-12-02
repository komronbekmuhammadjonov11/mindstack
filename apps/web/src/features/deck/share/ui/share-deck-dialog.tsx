import type { Deck, ShareInfo } from "@flashcard/shared";
import { Link } from "@tanstack/react-router";
import { Copy, Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useSession } from "@/entities/session";
import { errorMessage } from "@/shared/api";
import { Button, buttonVariants } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";
import { NothingToShareError, shareApi, shareUrl } from "../api/share-deck";

interface ShareDeckDialogProps {
  deck: Deck;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Shares a deck by link. Whoever opens the link can copy the cards into their own collection;
 * the link shows the cards as they were when last shared, until the owner shares again.
 */
export function ShareDeckDialog({ deck, open, onOpenChange }: ShareDeckDialogProps) {
  const { t } = useTranslation();
  const signedIn = useSession((state) => state.user !== null);

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("share.title")}
      description={deck.name}
    >
      {signedIn ? (
        <ShareControls deck={deck} />
      ) : (
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">{t("share.signInFirst")}</p>
          <Link to="/auth" className={buttonVariants({ variant: "cta", className: "h-11" })}>
            {t("account.signInCta")}
          </Link>
        </div>
      )}
    </ResponsiveDialog>
  );
}

function ShareControls({ deck }: { deck: Deck }) {
  const { t, i18n } = useTranslation();
  const [share, setShare] = useState<ShareInfo | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    shareApi
      .get(deck.id)
      .then(setShare)
      .catch((error: unknown) => {
        toast.error(errorMessage(error, t));
        setShare(null);
      });
  }, [deck.id, t]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error(error instanceof NothingToShareError ? t("share.empty") : errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  }

  if (share === undefined) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{t("share.loading")}</p>;
  }

  if (share === null) {
    return (
      <div className="grid gap-3">
        <p className="text-sm text-muted-foreground">{t("share.intro")}</p>
        <Button
          variant="cta"
          className="h-11"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              setShare(await shareApi.publish(deck));
            })
          }
        >
          <Link2 />
          {t("share.create")}
        </Button>
      </div>
    );
  }

  const url = shareUrl(share.slug);
  const canShare = typeof navigator.share === "function";

  return (
    <div className="grid gap-3">
      <div className="flex gap-2">
        <Input
          readOnly
          value={url}
          aria-label={t("share.link")}
          onFocus={(event) => event.currentTarget.select()}
          className="h-11 flex-1"
        />
        <Button
          variant="outline"
          size="icon"
          className="size-11"
          aria-label={t("share.copy")}
          title={t("share.copy")}
          onClick={() =>
            void navigator.clipboard
              .writeText(url)
              .then(() => toast.success(t("share.copied")))
              .catch(() => toast.error(t("share.copyFailed")))
          }
        >
          <Copy />
        </Button>
      </div>
      {canShare && (
        <Button
          variant="cta"
          className="h-11"
          onClick={() => void navigator.share({ title: deck.name, url }).catch(() => undefined)}
        >
          <Share2 />
          {t("share.send")}
        </Button>
      )}
      <p className="text-xs text-muted-foreground">
        {t("share.status", {
          count: share.noteCount,
          date: new Date(share.updatedAt).toLocaleString(i18n.language, {
            dateStyle: "medium",
            timeStyle: "short",
          }),
        })}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="outline"
          className="h-11 rounded-full"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              setShare(await shareApi.publish(deck));
              toast.success(t("share.updated"));
            })
          }
        >
          {t("share.update")}
        </Button>
        <Button
          variant="ghost"
          className="h-11 rounded-full text-destructive hover:text-destructive"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await shareApi.unpublish(deck.id);
              setShare(null);
              toast(t("share.stopped"));
            })
          }
        >
          {t("share.stop")}
        </Button>
      </div>
    </div>
  );
}
