import type { Deck } from "@flashcard/shared";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { renameDeck } from "@/entities/deck";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";

interface RenameDeckDialogProps {
  deck: Deck;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RenameDeckDialog({ deck, open, onOpenChange }: RenameDeckDialogProps) {
  const { t } = useTranslation();

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange} title={t("renameDeck.title")}>
      <RenameForm deck={deck} onDone={() => onOpenChange(false)} />
    </ResponsiveDialog>
  );
}

function RenameForm({ deck, onDone }: { deck: Deck; onDone: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState(deck.name);
  const trimmed = name.trim();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!trimmed) return;
    try {
      if (trimmed !== deck.name) await renameDeck(deck.id, trimmed);
      onDone();
    } catch {
      toast.error(t("common.saveError"));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="deck-rename">{t("createDeck.nameLabel")}</Label>
        <Input
          id="deck-rename"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          autoComplete="off"
          autoFocus
          onFocus={(event) => event.target.select()}
          className="h-11 text-base"
        />
      </div>
      <Button type="submit" disabled={!trimmed} className="h-11 text-base">
        {t("common.save")}
      </Button>
    </form>
  );
}
