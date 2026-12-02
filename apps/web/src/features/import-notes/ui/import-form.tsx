import { CardField } from "@flashcard/shared";
import { Upload } from "lucide-react";
import { type ChangeEvent, type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { insertNotes, type NoteDraft, noteTypeIdFor } from "@/entities/note";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { NativeSelect } from "@/shared/ui/native-select";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";
import { detectSeparator, parseRows, SEPARATORS, type Separator } from "../lib/parse-delimited";

const PREVIEW_ROWS = 5;

interface ImportFormProps {
  deckId: string;
  onImported: (count: number) => void;
}

export function ImportForm({ deckId, onImported }: ImportFormProps) {
  const { t } = useTranslation();
  const id = useId();
  const [text, setText] = useState("");
  const [separator, setSeparator] = useState<Separator | "auto">("auto");
  const [reversed, setReversed] = useState(false);
  const [skipHeader, setSkipHeader] = useState(false);
  const [saving, setSaving] = useState(false);

  const effective = separator === "auto" ? detectSeparator(text) : separator;
  const rows = parseRows(text, effective).slice(skipHeader ? 1 : 0);
  // Front and back are both required; a third column, if any, becomes the description.
  const usable = rows.filter(([front, back]) => front && back);
  const hasDescriptions = rows.some((cells) => cells[2]);
  const skipped = rows.length - usable.length;

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setText(await file.text());
    event.target.value = "";
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (usable.length === 0 || saving) return;
    const noteTypeId = noteTypeIdFor(reversed);
    setSaving(true);
    try {
      const drafts: NoteDraft[] = usable.map(([front = "", back = "", description = ""]) => ({
        deckId,
        noteTypeId,
        fields: {
          [CardField.Front]: front,
          [CardField.Back]: back,
          [CardField.Description]: description,
          [CardField.Image]: "",
        },
        tags: [],
      }));
      await insertNotes(drafts);
      onImported(drafts.length);
    } catch {
      toast.error(t("common.saveError"));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <div className="grid gap-2">
        <div className="flex items-end justify-between gap-3">
          <Label htmlFor={`${id}-text`}>{t("import.textLabel")}</Label>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors hover:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring">
            <Upload className="size-4" />
            {t("import.chooseFile")}
            <input
              type="file"
              accept=".csv,.tsv,.txt,text/csv,text/plain"
              onChange={readFile}
              className="sr-only"
            />
          </label>
        </div>
        <Textarea
          id={`${id}-text`}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("import.textPlaceholder")}
          rows={8}
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-sep`}>{t("import.separator")}</Label>
          <NativeSelect
            id={`${id}-sep`}
            value={separator}
            onChange={(event) => setSeparator(event.target.value as Separator | "auto")}
          >
            <option value="auto">
              {t("import.separatorAuto", { detected: t(`import.sep.${detectSeparator(text)}`) })}
            </option>
            {SEPARATORS.map((value) => (
              <option key={value} value={value}>
                {t(`import.sep.${value}`)}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex items-center justify-between gap-4 self-end rounded-2xl border bg-card px-4 py-3">
          <label htmlFor={`${id}-reverse`} className="grid gap-0.5 text-sm font-medium">
            {t("noteForm.reverse")}
            <span className="font-normal text-muted-foreground">{t("noteForm.reverseHint")}</span>
          </label>
          <Switch id={`${id}-reverse`} checked={reversed} onCheckedChange={setReversed} />
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={skipHeader}
          onChange={(event) => setSkipHeader(event.target.checked)}
          className="size-4 accent-primary"
        />
        {t("import.skipHeader")}
      </label>

      {rows.length > 0 && (
        <section className="grid gap-2" aria-label={t("import.preview")}>
          <div className="overflow-hidden rounded-xl border">
            <table className="w-full table-fixed text-sm">
              <thead className="bg-muted text-left text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">{t("noteForm.front")}</th>
                  <th className="px-3 py-2 font-medium">{t("noteForm.back")}</th>
                  {hasDescriptions && (
                    <th className="px-3 py-2 font-medium">{t("noteForm.description")}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, PREVIEW_ROWS).map((cells, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: preview rows have no identity and never reorder
                  <tr key={index} className="border-t">
                    <td className="truncate px-3 py-2">{cells[0]}</td>
                    <td className="truncate px-3 py-2 text-muted-foreground">{cells[1]}</td>
                    {hasDescriptions && (
                      <td className="truncate px-3 py-2 text-muted-foreground">{cells[2]}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-muted-foreground">
            {t("import.summary", { count: usable.length })}
            {skipped > 0 && ` ${t("import.skipped", { count: skipped })}`}
          </p>
        </section>
      )}

      <Button
        type="submit"
        disabled={usable.length === 0 || saving}
        className="h-11 text-base sm:w-fit sm:px-6"
      >
        {t("import.submit", { count: usable.length })}
      </Button>
    </form>
  );
}
