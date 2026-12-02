import { Link, useNavigate } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { listCardsOfNote } from "@/entities/card";
import { useDeck } from "@/entities/deck";
import { useNote } from "@/entities/note";
import { useDeleteNote } from "@/features/delete-note";
import { NoteForm } from "@/features/edit-note";
import { Button } from "@/shared/ui/button";
import { NotFound } from "@/shared/ui/not-found";

function BackLink({ deckId, label }: { deckId: string; label: string }) {
  return (
    <Link
      to="/decks/$deckId"
      params={{ deckId }}
      className="mb-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      {label}
    </Link>
  );
}

export function AddNotePage({ deckId }: { deckId: string }) {
  const { t } = useTranslation();
  const deck = useDeck(deckId);

  if (deck === undefined) return null;
  if (deck === null) return <NotFound title={t("deck.notFound")} />;

  return (
    <>
      <header className="mb-6">
        <BackLink deckId={deckId} label={deck.name} />
        <h1 className="text-2xl font-semibold tracking-tight">{t("noteForm.addTitle")}</h1>
      </header>
      <NoteForm mode="create" deckId={deckId} />
    </>
  );
}

export function EditNotePage({ noteId }: { noteId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const note = useNote(noteId);
  const deckId = useLiveQuery(
    async () => (await listCardsOfNote(noteId))[0]?.deckId ?? null,
    [noteId],
  );
  const deleteNote = useDeleteNote();

  if (note === undefined || deckId === undefined) return null;
  if (note === null || deckId === null) return <NotFound title={t("notes.notFound")} />;

  const backToDeck = () => void navigate({ to: "/decks/$deckId", params: { deckId } });

  return (
    <>
      <header className="mb-6">
        <BackLink deckId={deckId} label={t("common.back")} />
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{t("noteForm.editTitle")}</h1>
          <Button
            variant="ghost"
            size="icon"
            className="size-10 text-muted-foreground"
            aria-label={t("notes.delete")}
            onClick={async () => {
              await deleteNote(noteId);
              backToDeck();
            }}
          >
            <Trash2 />
          </Button>
        </div>
      </header>
      <NoteForm key={note.id} mode="edit" note={note} deckId={deckId} onSaved={backToDeck} />
    </>
  );
}
