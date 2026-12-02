import { Link } from "@tanstack/react-router";
import { MoreVertical, Pause, Pencil, Play, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { QueueKind } from "@/entities/card";
import { useDeleteNote } from "@/features/note/delete";
import { setNoteSuspended } from "@/features/note/toggle-suspend";
import { cn } from "@/shared/lib/utils";
import { useMediaUrl } from "@/shared/media";
import { Button, buttonVariants } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { DeckNoteRow } from "../model/use-deck-notes";

/** Rendering thousands of rows at once would be slow; the full card browser comes later. */
const PAGE_SIZE = 100;

const STAGE_COLOR: Record<QueueKind, string> = {
  new: "bg-sky-500",
  learning: "bg-rose-500",
  review: "bg-emerald-500",
};

export function NoteList({ notes }: { notes: DeckNoteRow[] }) {
  const { t } = useTranslation();
  const deleteNote = useDeleteNote();
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE_SIZE);

  const needle = query.trim().toLowerCase();
  const visible = needle
    ? notes.filter((note) =>
        [note.front, note.back, note.description, ...note.tags].some((text) =>
          text.toLowerCase().includes(needle),
        ),
      )
    : notes;

  return (
    <section className="grid gap-3">
      <label className="relative block">
        <span className="sr-only">{t("deck.search")}</span>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("deck.search")}
          className="h-12 w-full rounded-2xl border bg-card pr-4 pl-11 text-base shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </label>

      {notes.length === 0 && (
        <p className="rounded-2xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
          {t("deck.noNotes")}
        </p>
      )}
      {notes.length > 0 && visible.length === 0 && (
        <p className="px-6 py-10 text-center text-sm text-muted-foreground">
          {t("deck.noResults")}
        </p>
      )}

      {visible.length > 0 && (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
          {visible.slice(0, shown).map((note) => (
            <li
              key={note.id}
              className={cn("flex items-center gap-1 pr-1", note.suspended && "opacity-55")}
            >
              <Link
                to="/notes/$noteId"
                params={{ noteId: note.id }}
                className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 outline-none transition-colors hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <span
                  className={cn("h-9 w-1 shrink-0 rounded-full", STAGE_COLOR[note.stage])}
                  title={t(`queue.${note.stage}`)}
                />
                {note.imageId && <NoteThumbnail id={note.imageId} />}
                <span className="grid min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-semibold">{note.front || "—"}</span>
                    {note.suspended && (
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        {t("notes.suspendedBadge")}
                      </span>
                    )}
                  </span>
                  <span className="truncate text-sm text-muted-foreground">
                    {[note.back, ...note.tags.map((tag) => `#${tag}`)].filter(Boolean).join("  ") ||
                      " "}
                  </span>
                </span>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t("deck.more")}
                  className={buttonVariants({
                    variant: "ghost",
                    size: "icon",
                    className: "size-10 text-muted-foreground",
                  })}
                >
                  <MoreVertical />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-44">
                  <DropdownMenuItem
                    render={<Link to="/notes/$noteId" params={{ noteId: note.id }} />}
                  >
                    <Pencil />
                    {t("deck.edit")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={async () => {
                      await setNoteSuspended(note.id, !note.suspended);
                      toast(t(note.suspended ? "notes.unsuspended" : "notes.suspended"));
                    }}
                  >
                    {note.suspended ? <Play /> : <Pause />}
                    {t(note.suspended ? "notes.unsuspend" : "notes.suspend")}
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onClick={() => void deleteNote(note.id)}>
                    <Trash2 />
                    {t("notes.delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}

      {visible.length > shown && (
        <Button
          variant="ghost"
          className="h-11 w-full"
          onClick={() => setShown((n) => n + PAGE_SIZE)}
        >
          {t("deck.showMore", { count: visible.length - shown })}
        </Button>
      )}
    </section>
  );
}

function NoteThumbnail({ id }: { id: string }) {
  const url = useMediaUrl(id);
  return url ? (
    <img src={url} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
  ) : (
    <span className="size-10 shrink-0 rounded-lg bg-muted" />
  );
}
