import { CardField, type Note } from "@flashcard/shared";
import {
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  useId,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { flattenDeckTree, useDecks } from "@/entities/deck";
import { insertNotes, isReversed, noteTypeIdFor, updateNote } from "@/entities/note";
import { ImageTooLargeError } from "@/shared/media";
import { Button } from "@/shared/ui/button";
import { ImageInput, readPastedImage } from "@/shared/ui/image-input";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { NativeSelect } from "@/shared/ui/native-select";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";
import { formatTags, parseTags } from "../lib/tags";

// Remembered between visits, so adding many cards of one kind needs no extra taps.
const REVERSE_KEY = "fc-reverse";

function readReverse(): boolean {
  try {
    return localStorage.getItem(REVERSE_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberReverse(value: boolean) {
  try {
    localStorage.setItem(REVERSE_KEY, value ? "1" : "0");
  } catch {
    // Not remembering the choice is fine.
  }
}

type NoteFormProps =
  | { mode: "create"; deckId: string }
  | { mode: "edit"; note: Note; deckId: string; onSaved: () => void };

/**
 * A card is front and back (required), plus an optional description, picture and tags.
 * Enter on the front jumps to the back; Enter on the back saves, so a list of words can be
 * typed without touching the mouse. Shift+Enter adds a new line.
 */
export function NoteForm(props: NoteFormProps) {
  const { t } = useTranslation();
  const decks = useDecks();
  const id = useId();
  const frontRef = useRef<HTMLTextAreaElement>(null);
  const backRef = useRef<HTMLTextAreaElement>(null);
  const initial = props.mode === "edit" ? props.note.fields : {};

  const [deckId, setDeckId] = useState(props.deckId);
  const [reversed, setReversed] = useState(() =>
    props.mode === "edit" ? isReversed(props.note.noteTypeId) : readReverse(),
  );
  const [front, setFront] = useState(initial[CardField.Front] ?? "");
  const [back, setBack] = useState(initial[CardField.Back] ?? "");
  const [description, setDescription] = useState(initial[CardField.Description] ?? "");
  const [imageId, setImageId] = useState<string | null>(initial[CardField.Image] || null);
  const [tags, setTags] = useState(() =>
    props.mode === "edit" ? formatTags(props.note.tags) : "",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (saving) return;
    if (!front.trim() || !back.trim()) {
      setError(t("noteForm.errorRequired"));
      (front.trim() ? backRef : frontRef).current?.focus();
      return;
    }
    setError(null);
    setSaving(true);
    const fields = {
      [CardField.Front]: front.trim(),
      [CardField.Back]: back.trim(),
      [CardField.Description]: description.trim(),
      [CardField.Image]: imageId ?? "",
    };
    const noteTypeId = noteTypeIdFor(reversed);
    try {
      if (props.mode === "create") {
        await insertNotes([{ deckId, noteTypeId, fields, tags: parseTags(tags) }]);
        toast.success(t("noteForm.added"), { id: "note-added" });
        setFront("");
        setBack("");
        setDescription("");
        setImageId(null);
        frontRef.current?.focus();
      } else {
        await updateNote(props.note, { noteTypeId, fields, tags: parseTags(tags) }, deckId);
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

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void save();
    }
  }

  /** Enter moves on (or saves) in the front and back fields; Shift+Enter is a new line. */
  function enterGoesTo(next: () => void) {
    return (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key !== "Enter" || event.shiftKey || event.metaKey || event.ctrlKey) return;
      if (event.nativeEvent.isComposing) return;
      event.preventDefault();
      next();
    };
  }

  async function handlePaste(event: ClipboardEvent<HTMLFormElement>) {
    try {
      const pasted = await readPastedImage(event);
      if (pasted) setImageId(pasted);
    } catch (pasteError) {
      toast.error(
        t(pasteError instanceof ImageTooLargeError ? "imageInput.tooLarge" : "imageInput.error"),
      );
    }
  }

  const fieldClass = "min-h-14 rounded-2xl px-4 py-3.5 text-lg md:text-lg";

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      className="grid gap-5"
    >
      <div className="grid gap-2">
        <Label htmlFor={`${id}-front`}>{t("noteForm.front")}</Label>
        <Textarea
          ref={frontRef}
          id={`${id}-front`}
          value={front}
          onChange={(event) => setFront(event.target.value)}
          onKeyDown={enterGoesTo(() => backRef.current?.focus())}
          placeholder={t("noteForm.frontPlaceholder")}
          enterKeyHint="next"
          rows={1}
          autoFocus
          aria-required
          className={fieldClass}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor={`${id}-back`}>{t("noteForm.back")}</Label>
        <Textarea
          ref={backRef}
          id={`${id}-back`}
          value={back}
          onChange={(event) => setBack(event.target.value)}
          onKeyDown={enterGoesTo(() => void save())}
          placeholder={t("noteForm.backPlaceholder")}
          enterKeyHint="done"
          rows={1}
          aria-required
          className={fieldClass}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor={`${id}-description`}>
          {t("noteForm.description")}
          <span className="font-normal text-muted-foreground">{t("noteForm.optional")}</span>
        </Label>
        <Textarea
          id={`${id}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={t("noteForm.descriptionPlaceholder")}
          rows={2}
          className="min-h-20 rounded-2xl px-4 py-3 text-base md:text-base"
        />
      </div>

      <div className="grid gap-2">
        <span className="text-sm font-medium">
          {t("noteForm.image")}{" "}
          <span className="font-normal text-muted-foreground">{t("noteForm.optional")}</span>
        </span>
        <ImageInput value={imageId} onChange={setImageId} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor={`${id}-tags`}>
          {t("noteForm.tags")}
          <span className="font-normal text-muted-foreground">{t("noteForm.optional")}</span>
        </Label>
        <Input
          id={`${id}-tags`}
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          placeholder={t("noteForm.tagsPlaceholder")}
          autoComplete="off"
          className="h-12 rounded-2xl px-4 text-base md:text-base"
        />
      </div>

      <div className="flex items-center justify-between gap-4 rounded-2xl border bg-card px-4 py-3.5">
        <Label htmlFor={`${id}-reverse`} className="grid gap-0.5">
          <span>{t("noteForm.reverse")}</span>
          <span className="text-sm font-normal text-muted-foreground">
            {t("noteForm.reverseHint")}
          </span>
        </Label>
        <Switch
          id={`${id}-reverse`}
          checked={reversed}
          onCheckedChange={(checked) => {
            setReversed(checked);
            if (props.mode === "create") rememberReverse(checked);
          }}
        />
      </div>

      {props.mode === "create" && decks && decks.length > 1 && (
        <div className="grid gap-2">
          <Label htmlFor={`${id}-deck`}>{t("noteForm.deck")}</Label>
          <NativeSelect
            id={`${id}-deck`}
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

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <Button
        type="submit"
        variant="cta"
        disabled={saving}
        className="h-14 text-base font-bold tracking-wide uppercase"
      >
        {t(props.mode === "create" ? "noteForm.add" : "common.save")}
      </Button>
    </form>
  );
}
