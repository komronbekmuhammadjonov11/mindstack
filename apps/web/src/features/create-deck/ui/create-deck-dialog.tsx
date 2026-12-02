import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { createDeck, flattenDeckTree, useDecks } from "@/entities/deck";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { NativeSelect } from "@/shared/ui/native-select";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";

interface CreateDeckDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Preselects a parent, for "add sub-deck". */
  parentId?: string | null;
}

export function CreateDeckDialog({ open, onOpenChange, parentId = null }: CreateDeckDialogProps) {
  const { t } = useTranslation();

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t(parentId ? "createDeck.subTitle" : "createDeck.title")}
      description={t("createDeck.description")}
    >
      <CreateDeckForm defaultParentId={parentId} onDone={() => onOpenChange(false)} />
    </ResponsiveDialog>
  );
}

function CreateDeckForm({
  defaultParentId,
  onDone,
}: {
  defaultParentId: string | null;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const decks = useDecks();
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState(defaultParentId ?? "");
  const [saving, setSaving] = useState(false);
  const trimmed = name.trim();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await createDeck({ name: trimmed, parentId: parentId || null });
      onDone();
    } catch {
      toast.error(t("common.saveError"));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="deck-name">{t("createDeck.nameLabel")}</Label>
        <Input
          id="deck-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t("createDeck.namePlaceholder")}
          maxLength={120}
          autoComplete="off"
          autoFocus
          className="h-11 text-base"
        />
      </div>
      {decks && decks.length > 0 && (
        <div className="grid gap-2">
          <Label htmlFor="deck-parent">{t("createDeck.parentLabel")}</Label>
          <NativeSelect
            id="deck-parent"
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
          >
            <option value="">{t("createDeck.noParent")}</option>
            {flattenDeckTree(decks).map(({ deck, depth }) => (
              <option key={deck.id} value={deck.id}>
                {"  ".repeat(depth)}
                {deck.name}
              </option>
            ))}
          </NativeSelect>
        </div>
      )}
      <Button type="submit" disabled={!trimmed || saving} className="h-11 text-base">
        {t("createDeck.submit")}
      </Button>
    </form>
  );
}
