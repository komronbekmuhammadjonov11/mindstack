import { CircleCheck, FileArchive, LoaderCircle } from "lucide-react";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";
import {
  type ImportProgress,
  type ImportResult,
  importAnkiPackage,
  NotAnkiError,
} from "../api/import-anki";

type Status =
  | { kind: "idle" }
  | { kind: "working"; progress: ImportProgress }
  | { kind: "done"; result: ImportResult }
  | { kind: "failed"; message: string };

export function AnkiImportForm({ onFinish }: { onFinish: () => void }) {
  const { t } = useTranslation();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [keepProgress, setKeepProgress] = useState(true);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function start() {
    if (!file) return;
    setStatus({ kind: "working", progress: { stage: "reading" } });
    try {
      const result = await importAnkiPackage(file, { keepProgress }, (progress) =>
        setStatus({ kind: "working", progress }),
      );
      setStatus({ kind: "done", result });
    } catch (error) {
      setStatus({
        kind: "failed",
        message: t(error instanceof NotAnkiError ? "ankiImport.notAnki" : "ankiImport.failed"),
      });
    }
  }

  if (status.kind === "done") {
    const { result } = status;
    return (
      <div className="flex flex-col items-center gap-4 rounded-3xl border bg-card p-6 text-center">
        <CircleCheck className="size-12 text-emerald-500" />
        <p className="text-lg font-semibold">{t("ankiImport.done")}</p>
        <p className="text-sm text-muted-foreground">
          {t("ankiImport.summary", {
            cards: result.cards,
            decks: result.decks,
            images: result.images,
            reviews: result.reviews,
          })}
        </p>
        <Button variant="cta" className="h-12 w-full text-base" onClick={onFinish}>
          {t("ankiImport.toDecks")}
        </Button>
      </div>
    );
  }

  const working = status.kind === "working";
  const progress = working ? status.progress : null;

  return (
    <div className="grid gap-5">
      <button
        type="button"
        disabled={working}
        onClick={() => input.current?.click()}
        className="flex flex-col items-center gap-2 rounded-3xl border-2 border-dashed px-6 py-10 text-center outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
      >
        <FileArchive className="size-10 text-primary" />
        <span className="font-semibold">{file ? file.name : t("ankiImport.choose")}</span>
        <span className="text-sm text-muted-foreground">
          {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : t("ankiImport.chooseHint")}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept=".apkg,.colpkg"
        hidden
        onChange={(event) => {
          setFile(event.target.files?.[0] ?? null);
          setStatus({ kind: "idle" });
          event.target.value = "";
        }}
      />

      <div className="flex items-center justify-between gap-4 rounded-2xl border bg-card px-4 py-3.5">
        <label htmlFor={`${id}-progress`} className="grid gap-0.5 text-sm font-medium">
          {t("ankiImport.keepProgress")}
          <span className="font-normal text-muted-foreground">
            {t("ankiImport.keepProgressHint")}
          </span>
        </label>
        <Switch
          id={`${id}-progress`}
          checked={keepProgress}
          onCheckedChange={setKeepProgress}
          disabled={working}
        />
      </div>

      {progress && (
        <p
          className="flex items-center justify-center gap-2 text-sm text-muted-foreground"
          aria-live="polite"
        >
          <LoaderCircle className="size-4 animate-spin" />
          {t(`ankiImport.stage.${progress.stage}`, {
            done: progress.done ?? 0,
            total: progress.total ?? 0,
          })}
        </p>
      )}
      {status.kind === "failed" && (
        <p role="alert" className="text-center text-sm font-medium text-destructive">
          {status.message}
        </p>
      )}

      <Button
        variant="cta"
        disabled={!file || working}
        className="h-13 text-base font-bold"
        onClick={() => void start()}
      >
        {t("ankiImport.start")}
      </Button>
      <p className="text-xs text-muted-foreground">{t("ankiImport.note")}</p>
    </div>
  );
}
