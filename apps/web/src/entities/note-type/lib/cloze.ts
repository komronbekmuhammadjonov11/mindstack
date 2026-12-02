/** Matches {{c1::answer}} and {{c1::answer::hint}}. The answer may contain HTML. */
const CLOZE = /\{\{c(\d+)::([\s\S]*?)(?:::([\s\S]*?))?\}\}/g;

/** The distinct cloze numbers used in a text, ascending. */
export function clozeNumbers(text: string): number[] {
  const numbers = new Set<number>();
  for (const match of text.matchAll(CLOZE)) {
    const n = Number(match[1]);
    if (n > 0) numbers.add(n);
  }
  return [...numbers].sort((a, b) => a - b);
}

/** The number to use for a new cloze: one more than the highest so far. */
export function nextClozeNumber(text: string): number {
  return Math.max(0, ...clozeNumbers(text)) + 1;
}

/**
 * Renders the card for cloze `n`. On the front the active cloze is hidden behind "[...]" or its
 * hint; on the back it is revealed and highlighted. Other clozes always show their answer.
 */
export function renderCloze(text: string, n: number, side: "front" | "back"): string {
  return text.replace(CLOZE, (_, num: string, answer: string, hint: string | undefined) => {
    if (Number(num) !== n) return answer;
    if (side === "back") return `<span class="cloze">${answer}</span>`;
    return `<span class="cloze">[${hint ?? "..."}]</span>`;
  });
}

/** The text with every cloze replaced by its answer, for previews. */
export function stripCloze(text: string): string {
  return text.replace(CLOZE, (_, _num: string, answer: string) => answer);
}
