import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { type ClipboardEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ImageTooLargeError, imageFiles, saveImage, useMediaUrl } from "@/shared/media";

interface ImageInputProps {
  /** Media ID, or null when there is no image. */
  value: string | null;
  onChange: (id: string | null) => void;
}

/** One optional picture: pick from the gallery or camera, preview it, remove it. */
export function ImageInput({ value, onChange }: ImageInputProps) {
  const { t } = useTranslation();
  const url = useMediaUrl(value);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(files: File[]) {
    const [file] = files;
    if (!file) return;
    setBusy(true);
    try {
      onChange(await saveImage(file));
    } catch (error) {
      toast.error(
        t(error instanceof ImageTooLargeError ? "imageInput.tooLarge" : "imageInput.error"),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {value ? (
        <div className="relative w-fit max-w-full">
          {url ? (
            <img
              src={url}
              alt=""
              className="max-h-48 max-w-full rounded-2xl border object-contain"
            />
          ) : (
            <div className="size-32 rounded-2xl bg-muted" />
          )}
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={t("imageInput.remove")}
            className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full bg-background/90 shadow-sm backdrop-blur transition-colors hover:bg-background"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="flex h-24 w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed text-muted-foreground outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
        >
          {busy ? (
            <LoaderCircle className="size-6 animate-spin" />
          ) : (
            <ImagePlus className="size-6" />
          )}
          <span className="text-sm font-medium">{t("imageInput.add")}</span>
          <span className="text-xs">{t("imageInput.hint")}</span>
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          void pick(imageFiles(event.target.files));
          event.target.value = "";
        }}
      />
    </>
  );
}

/** Lets a form accept a pasted image (Ctrl+V) anywhere inside it. */
export async function readPastedImage(event: ClipboardEvent): Promise<string | null> {
  const [file] = imageFiles(event.clipboardData.files);
  if (!file) return null;
  event.preventDefault();
  return saveImage(file);
}
