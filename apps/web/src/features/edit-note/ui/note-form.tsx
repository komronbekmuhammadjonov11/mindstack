import { BuiltinNoteTypeId, type Note } from "@flashcard/shared";
import { Brackets } from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { flattenDeckTree, useDecks } from "@/entities/deck";
import { insertNotes, updateNote } from "@/entities/note";
import {
  cardOrdinals,
  fieldNameKey,
  getNoteType,
  listNoteTypes,
  nextClozeNumber,
  noteTypeNameKey,
} from "@/entities/note-type";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { NativeSelect } from "@/shared/ui/native-select";
import { RichTextEditor, type RichTextEditorHandle } from "@/shared/ui/rich-text-editor";
import { SegmentedControl } from "@/shared/ui/segmented-control";
import { formatTags, parseTags } from "../lib/tags";

// Remembered between visits, so adding many cards of one kind needs no extra clicks.
const LAST_TYPE_KEY = "fc-last-note-type";

function readLastType(): string {
  try {
    const id = localStorage.getItem(LAST_TYPE_KEY);
    return id && getNoteType(id) ? id : BuiltinNoteTypeId.Basic;
  } catch {
    return BuiltinNoteTypeId.Basic;
  }
}

type NoteFormProps =
  | { mode: "create"; deckId: string }
  | { mode: "edit"; note: Note; deckId: string; onSaved: () => void };

export function NoteForm(props: NoteFormProps) {
  const { t } = useTranslation();
  const decks = useDecks();
  const idPrefix = useId();
  const firstEditor = useRef<RichTextEditorHandle>(null);

  const [deckId, setDeckId] = useState(props.deckId);
  const [noteTypeId, setNoteTypeId] = useState(() =>
    props.mode === "edit" ? props.note.noteTypeId : readLastType(),
  );
  const [fields, setFields] = useState<Record<string, string>>(() =>
    props.mode === "edit" ? props.note.fields : {},
  );
  const [tags, setTags] = useState(() =>
    props.mode === "edit" ? formatTags(props.note.tags) : "",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const noteType = getNoteType(noteTypeId);
  if (!noteType) return null;
  const isCloze = noteType.kind === "cloze";

  function changeType(id: string) {
    const next = getNoteType(id);
    if (!next || !noteType) return;
    // Carry the text over by position, so switching type does not lose what was typed.
    const carried = Object.fromEntries(
      next.fields.map((name, index) => [name, fields[noteType.fields[index] ?? ""] ?? ""]),
    );
    setNoteTypeId(id);
    setFields(carried);
    setError(null);
    try {
      localStorage.setItem(LAST_TYPE_KEY, id);
    } catch {
      // Not remembering the choice is fine.
    }
  }

  function insertCloze() {
    const text = fields[noteType?.fields[0] ?? ""] ?? "";
    const n = nextClozeNumber(text);
    firstEditor.current?.wrapSelection(`{{c${n}::`, "}}");
    return true;
  }

  async function save() {
    if (!noteType || saving) return;
    const ordinals = cardOrdinals(noteType, fields);
    if (ordinals.length === 0) {
      setError(t(isCloze ? "noteForm.errorNoCloze" : "noteForm.errorEmptyFront"));
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const values = Object.fromEntries(noteType.fields.map((name) => [name, fields[name] ?? ""]));
      if (props.mode === "create") {
        await insertNotes([
          { deckId, noteTypeId, fields: values, tags: parseTags(tags), ordinals },
        ]);
        toast.success(t("noteForm.added"), { id: "note-added" });
        setFields({});
        firstEditor.current?.focus();
      } else {
        await updateNote(props.note, { fields: values, tags: parseTags(tags) }, ordinals, deckId);
        toast.success(t("noteForm.saved"));
        props.onSaved();
      }
    } catch {
      toast.error(t("common.saveError"));
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void save();
  }

  const shortcuts = {
    "Mod-Enter": () => {
      void save();
      return true;
    },
    ...(isCloze && { "Mod-Shift-c": insertCloze }),
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      {props.mode === "create" && (
        <>
          <SegmentedControl
            ariaLabel={t("noteForm.type")}
            value={noteTypeId}
            onChange={changeType}
            options={listNoteTypes().map((type) => {
              const key = noteTypeNameKey(type.id);
              return { value: type.id, label: key ? t(key) : type.name };
            })}
          />
          {decks && decks.length > 1 && (
            <div className="grid gap-2">
              <Label htmlFor={`${idPrefix}-deck`}>{t("noteForm.deck")}</Label>
              <NativeSelect
                id={`${idPrefix}-deck`}
                value={deckId}
                onChange={(event) => setDeckId(event.target.value)}
              >
                {flattenDeckTree(decks).map(({ deck, depth }) => (
                  <option key={deck.id} value={deck.id}>
                    {"  ".repeat(depth)}
                    {deck.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
        </>
      )}

      {noteType.fields.map((name, index) => {
        const labelId = `${idPrefix}-field-${index}`;
        const labelKey = fieldNameKey(name);
        return (
          <div key={`${noteTypeId}-${name}`} className="grid gap-2">
            <span id={labelId} className="text-sm font-medium">
              {labelKey ? t(labelKey) : name}
            </span>
            <RichTextEditor
              ref={index === 0 ? firstEditor : undefined}
              labelId={labelId}
              value={fields[name] ?? ""}
              onChange={(html) => setFields((current) => ({ ...current, [name]: html }))}
              placeholder={index === 0 && isCloze ? t("noteForm.clozePlaceholder") : undefined}
              autoFocus={index === 0}
              shortcuts={shortcuts}
              toolbarExtra={
                index === 0 && isCloze ? (
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={insertCloze}
                    title={`${t("noteForm.cloze")} (Ctrl+Shift+C)`}
                    className="ml-auto flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-primary transition-colors hover:bg-accent"
                  >
                    <Brackets className="size-4" />
                    {t("noteForm.cloze")}
                  </button>
                ) : undefined
              }
            />
          </div>
        );
      })}

      <div className="grid gap-2">
        <Label htmlFor={`${idPrefix}-tags`}>{t("noteForm.tags")}</Label>
        <Input
          id={`${idPrefix}-tags`}
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          placeholder={t("noteForm.tagsPlaceholder")}
          autoComplete="off"
          className="h-11 text-base"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={saving} className="h-11 px-6 text-base">
          {t(props.mode === "create" ? "noteForm.add" : "common.save")}
        </Button>
        <span className="hidden text-sm text-muted-foreground sm:inline">Ctrl+Enter</span>
      </div>
    </form>
  );
}
