import { type CardSrs, CardState } from "@flashcard/shared";
import { newCardSrs } from "@flashcard/srs";
import type { AnkiCard } from "./read-package";

const DAY_MS = 86_400_000;

/** Anki field HTML → plain text with line breaks; sounds and other media markers dropped. */
export function htmlToText(html: string): string {
  const body = new DOMParser().parseFromString(
    html.replace(/\[sound:[^\]]*\]/g, "").replace(/<(br|div|p|li)\b/gi, "\n$&"),
    "text/html",
  ).body;
  return (body.textContent ?? "")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

/** The first image file referenced in some HTML. */
export function firstImage(html: string): string | null {
  const match = /<img\b[^>]*\bsrc\s*=\s*["']?([^"' >]+)/i.exec(html);
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

const CLOZE = /\{\{c\d+::([\s\S]*?)(?:::[\s\S]*?)?\}\}/g;

/** A cloze sentence becomes "sentence with ____" / the answers, like the local migration does. */
export function clozeToCard(text: string, extra: string) {
  const answers = [...text.matchAll(CLOZE)].map((match) => htmlToText(match[1] ?? ""));
  return {
    front: htmlToText(text.replace(CLOZE, "____")),
    back: answers.join(", "),
    description: [htmlToText(text.replace(CLOZE, "$1")), htmlToText(extra)]
      .filter(Boolean)
      .join("\n"),
  };
}

/**
 * Carries Anki's scheduling over, so studied cards keep their progress. FSRS collections store
 * the memory state; otherwise stability is approximated by the interval and difficulty by ease.
 */
export function convertSchedule(card: AnkiCard, collectionCreated: number, now: number): CardSrs {
  if (card.type === 0) return newCardSrs(now);
  let memory: { s?: number; d?: number } = {};
  try {
    memory = card.data ? (JSON.parse(card.data) as { s?: number; d?: number }) : {};
  } catch {
    // Old collections leave this empty or use it for other things.
  }
  const difficulty =
    memory.d ?? Math.min(10, Math.max(1, 5 + (2500 - (card.factor || 2500)) / 200));
  const base = { difficulty, reps: card.reps, lapses: card.lapses, learningSteps: 0 };

  if (card.type === 2) {
    const due = (collectionCreated + card.due * 86_400) * 1000;
    const interval = Math.max(1, card.ivl);
    return {
      ...base,
      state: CardState.Review,
      due,
      stability: memory.s ?? interval,
      scheduledDays: interval,
      lastReview: due - interval * DAY_MS,
    };
  }
  // Learning and relearning cards come back right away.
  return {
    ...base,
    state: card.type === 3 ? CardState.Relearning : CardState.Learning,
    due: now,
    stability: memory.s ?? 1,
    scheduledDays: 0,
    lastReview: now - DAY_MS,
  };
}

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  avif: "image/avif",
};

export function imageMime(name: string): string | null {
  return MIME[name.split(".").pop()?.toLowerCase() ?? ""] ?? null;
}
