import { FolderInput, Pause, Play, Tag, Trash2, X } from "lucide-react";
import { type FormEvent, lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { deleteNotes, restoreNote } from "@/entities/note";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { ResponsiveDialog } from "@/shared/ui/responsive-dialog";
import { moveNotes, setNotesSuspended, tagNotes } from "../api/bulk-edit";

const MoveDialog = lazy(async () => ({ default: (await import("./move-dialog")).MoveDialog }));

interface BulkActionsBarProps {
  noteIds: string[];
  /** Whether every selected note is suspended, so the button turns them back on instead. */
  allSuspended: boolean;
  onDone: () => void;
  onCancel: () => void;
}

/** The action bar shown at the bottom while notes are selected. */
export function BulkActionsBar({ noteIds, allSuspended, onDone, onCancel }: BulkActionsBarProps) {
  const { t } = useTranslation();
  const [dialog, setDialog] = useState<"move" | "tag" | null>(null);
  const count = noteIds.length;

  async function run(action: () => Promise<void>, message: string) {
    await action();
    toast(message);
    onDone();
  }

  async function remove() {
    const at = await deleteNotes(noteIds);
    toast(t("browse.deleted", { count }), {
      action: { label: t("common.undo"), onClick: () => void restoreNote(at) },
    });
    onDone();
  }

  const actions = [
    { key: "move", icon: FolderInput, label: t("browse.move"), onClick: () => setDialog("move") },
    {
      key: "suspend",
      icon: allSuspended ? Play : Pause,
      label: t(allSuspended ? "notes.unsuspend" : "notes.suspend"),
      onClick: () =>
        void run(
          () => setNotesSuspended(noteIds, !allSuspended),
          t(allSuspended ? "browse.unsuspended" : "browse.suspended", { count }),
        ),
    },
    { key: "tag", icon: Tag, label: t("browse.tag"), onClick: () => setDialog("tag") },
    { key: "delete", icon: Trash2, label: t("browse.delete"), onClick: () => void remove() },
  ];

  return (
    <>
      <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 px-3 pb-2">
        <div className="mx-auto flex max-w-2xl items-center gap-1 rounded-2xl border bg-popover p-1.5 shadow-lg">
          <Button
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label={t("browse.clearSelection")}
            onClick={onCancel}
          >
            <X />
          </Button>
          <span className="mr-auto pl-1 text-sm font-semibold tabular-nums">
            {t("browse.selected", { count })}
          </span>
          {actions.map(({ key, icon: Icon, label, onClick }) => (
            <Button
              key={key}
              variant="ghost"
              size="icon"
              className={key === "delete" ? "size-10 text-destructive" : "size-10"}
              aria-label={label}
              title={label}
              disabled={count === 0}
              onClick={onClick}
            >
              <Icon />
            </Button>
          ))}
        </div>
      </div>

      <Suspense>
        {dialog === "move" && (
          <MoveDialog
            open
            onOpenChange={() => setDialog(null)}
            onPick={(deckId) => {
              setDialog(null);
              void run(() => moveNotes(noteIds, deckId), t("browse.moved", { count }));
            }}
          />
        )}
      </Suspense>
      {dialog === "tag" && (
        <TagDialog
          onClose={() => setDialog(null)}
          onTag={(tag) => {
            setDialog(null);
            void run(() => tagNotes(noteIds, tag), t("browse.tagged", { count, tag }));
          }}
        />
      )}
    </>
  );
}

function TagDialog({ onClose, onTag }: { onClose: () => void; onTag: (tag: string) => void }) {
  const { t } = useTranslation();
  const [tag, setTag] = useState("");
  const clean = tag
    .trim()
    .replace(/[\s,]+/g, "-")
    .slice(0, 60);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (clean) onTag(clean);
  }

  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && onClose()} title={t("browse.tagTitle")}>
      <form onSubmit={submit} className="grid gap-3">
        <Input
          value={tag}
          onChange={(event) => setTag(event.target.value)}
          placeholder={t("noteForm.tagsPlaceholder")}
          aria-label={t("noteForm.tags")}
          autoFocus
          className="h-12 rounded-2xl px-4 text-base md:text-base"
        />
        <Button type="submit" variant="cta" disabled={!clean} className="h-12 text-base">
          {t("browse.tag")}
        </Button>
      </form>
    </ResponsiveDialog>
  );
}
