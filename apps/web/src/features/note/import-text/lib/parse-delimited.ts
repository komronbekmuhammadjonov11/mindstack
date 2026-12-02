export const SEPARATORS = ["tab", "semicolon", "comma", "dash"] as const;
export type Separator = (typeof SEPARATORS)[number];

const DELIMITER: Record<Exclude<Separator, "dash">, string> = {
  tab: "\t",
  semicolon: ";",
  comma: ",",
};

/** Matches "word - meaning", with a hyphen, en dash or em dash surrounded by spaces. */
const DASH = /\s+[-–—]\s+/;

/** Guesses the separator from the first non-empty line. */
export function detectSeparator(text: string): Separator {
  const line = text.split(/\r?\n/).find((l) => l.trim()) ?? "";
  if (line.includes("\t")) return "tab";
  if (line.includes(";")) return "semicolon";
  if (DASH.test(line)) return "dash";
  return "comma";
}

/** CSV-style parsing: quoted cells may contain the delimiter, newlines and doubled quotes. */
function parseCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell.trim() === "") {
      quoted = true;
      cell = "";
    } else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  row.push(cell);
  rows.push(row);
  return rows;
}

/** Splits text into rows of trimmed cells, skipping blank lines. */
export function parseRows(text: string, separator: Separator): string[][] {
  const rows =
    separator === "dash"
      ? text.split(/\r?\n/).map((line) => {
          const match = DASH.exec(line);
          return match
            ? [line.slice(0, match.index), line.slice(match.index + match[0].length)]
            : [line];
        })
      : parseCsv(text, DELIMITER[separator]);
  return rows
    .map((cells) => cells.map((cell) => cell.trim()))
    .filter((cells) => cells.some(Boolean));
}
