import { Link, useNavigate } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Trash2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { listCardsOfNote } from "@/entities/card";
import { useDeck } from "@/entities/deck";
import { useNote } from "@/entities/note";
import { useDeleteNote } from "@/features/note/delete";
import { NoteForm } from "@/features/note/edit";
import { NotFound } from "@/shared/ui/not-found";
import { PageContent } from "@/shared/ui/page-content";
import { TopBar, topBarIconClass } from "@/shared/ui/top-bar";

function CloseLink({ deckId, label }: { deckId: string; label: string }) {
  return (
    <Link to="/decks/$deckId" params={{ deckId }} aria-label={label} className={topBarIconClass}>
      <X />
    </Link>
  );
}

export function AddNotePage({ deckId }: { deckId: string }) {
  const { t } = useTranslation();
  const deck = useDeck(deckId);

  if (deck === undefined) return <TopBar />;
  if (deck === null) return <NotFound title={t("deck.notFound")} />;

  return (
    <>
      <TopBar
        start={<CloseLink deckId={deckId} label={t("common.close")} />}
        title={t("noteForm.addTitle")}
      />
      <PageContent>
        <NoteForm mode="create" deckId={deckId} />
      </PageContent>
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

  if (note === undefined || deckId === undefined) return <TopBar />;
  if (note === null || deckId === null) return <NotFound title={t("notes.notFound")} />;

  const backToDeck = () => void navigate({ to: "/decks/$deckId", params: { deckId } });

  return (
    <>
      <TopBar
        start={<CloseLink deckId={deckId} label={t("common.close")} />}
        title={t("noteForm.editTitle")}
        end={
          <button
            type="button"
            className={topBarIconClass}
            aria-label={t("notes.delete")}
            onClick={async () => {
              await deleteNote(noteId);
              backToDeck();
            }}
          >
            <Trash2 />
          </button>
        }
      />
      <PageContent>
        <NoteForm key={note.id} mode="edit" note={note} deckId={deckId} onSaved={backToDeck} />
      </PageContent>
    </>
  );
}
