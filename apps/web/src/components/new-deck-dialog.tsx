import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createDeck } from "@/db/decks";
import { useIsDesktop } from "@/hooks/use-media-query";

interface NewDeckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** A dialog on desktop, a bottom sheet on phones. */
export function NewDeckDialog({ open, onOpenChange }: NewDeckDialogProps) {
  const { t } = useTranslation();
  const isDesktop = useIsDesktop();
  const form = <NewDeckForm onDone={() => onOpenChange(false)} />;

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("newDeck.title")}</DialogTitle>
            <DialogDescription>{t("newDeck.description")}</DialogDescription>
          </DialogHeader>
          {form}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{t("newDeck.title")}</DrawerTitle>
          <DrawerDescription>{t("newDeck.description")}</DrawerDescription>
        </DrawerHeader>
        <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{form}</div>
      </DrawerContent>
    </Drawer>
  );
}

function NewDeckForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const trimmed = name.trim();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await createDeck({ name: trimmed });
      onDone();
    } catch {
      toast.error(t("newDeck.error"));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="deck-name">{t("newDeck.nameLabel")}</Label>
        <Input
          id="deck-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t("newDeck.namePlaceholder")}
          maxLength={120}
          autoComplete="off"
          autoFocus
          className="h-11 text-base"
        />
      </div>
      <Button type="submit" disabled={!trimmed || saving} className="h-11 text-base">
        {t("newDeck.submit")}
      </Button>
    </form>
  );
}
