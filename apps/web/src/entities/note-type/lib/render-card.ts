import type { NoteType } from "@flashcard/shared";
import { htmlToText } from "@/shared/lib/html";
import { clozeNumbers, renderCloze, stripCloze } from "./cloze";

type Fields = Record<string, string>;

const TAG = /\{\{([^{}]+)\}\}/g;

/** Whether rendered HTML shows anything: text, or an image on its own. */
function hasContent(html: string): boolean {
  return htmlToText(html) !== "" || /<img\b/i.test(html);
}

function fill(
  template: string,
  fields: Fields,
  extra: { frontSide?: string; cloze?: (field: string) => string },
) {
  return template.replace(TAG, (_, raw: string) => {
    const tag = raw.trim();
    if (tag === "FrontSide") return extra.frontSide ?? "";
    if (tag.startsWith("cloze:")) return extra.cloze?.(tag.slice("cloze:".length)) ?? "";
    return fields[tag] ?? "";
  });
}

/**
 * Which cards a note produces, as template indexes. A standard note type makes one card per
 * template whose front is not empty; a cloze note makes one card per cloze number (index n - 1).
 */
export function cardOrdinals(noteType: NoteType, fields: Fields): number[] {
  if (noteType.kind === "cloze") {
    const field = noteType.fields[0] ?? "";
    return clozeNumbers(fields[field] ?? "").map((n) => n - 1);
  }
  return noteType.templates.flatMap((template, index) =>
    hasContent(fill(template.front, fields, {})) ? [index] : [],
  );
}

/** The front and back HTML of one card. The result is not sanitised; render it with HtmlContent. */
export function renderCard(
  noteType: NoteType,
  fields: Fields,
  ordinal: number,
): { front: string; back: string } {
  const template = noteType.kind === "cloze" ? noteType.templates[0] : noteType.templates[ordinal];
  if (!template) return { front: "", back: "" };
  const clozeFor = (side: "front" | "back") => (field: string) =>
    renderCloze(fields[field] ?? "", ordinal + 1, side);
  const front = fill(template.front, fields, { cloze: clozeFor("front") });
  const back = fill(template.back, fields, { frontSide: front, cloze: clozeFor("back") });
  return { front, back };
}

/** Plain-text first and second field, for list rows. */
export function notePreview(
  noteType: NoteType,
  fields: Fields,
): { primary: string; secondary: string } {
  const [first = "", second = ""] = noteType.fields.map((name) => fields[name] ?? "");
  // A picture-only field would otherwise show up as an empty row.
  const text = (html: string) => htmlToText(html) || (/<img\b/i.test(html) ? "🖼" : "");
  return { primary: text(stripCloze(first)), secondary: text(second) };
}
