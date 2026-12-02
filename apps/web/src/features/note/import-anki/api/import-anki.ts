import {
  type Card,
  CardField,
  CardState,
  type Deck,
  type Note,
  newId,
  type Rating,
  type ReviewLog,
} from "@flashcard/shared";
import { newCardSrs } from "@flashcard/srs";
import wasmUrl from "sql.js/dist/sql-wasm-browser.wasm?url";
import { ancestors, listDecks } from "@/entities/deck";
import { noteTypeIdFor } from "@/entities/note";
import { db, newRecordFields, requestPersistentStorage } from "@/shared/db";
import { saveImage } from "@/shared/media";
import { resendTable } from "@/shared/sync";
import { clozeToCard, convertSchedule, firstImage, htmlToText, imageMime } from "../lib/convert";
import type { AnkiCard, AnkiPackage } from "../lib/read-package";

export interface ImportProgress {
  stage: "reading" | "images" | "saving";
  done?: number;
  total?: number;
}

export interface ImportResult {
  decks: number;
  cards: number;
  images: number;
  reviews: number;
}

export class NotAnkiError extends Error {}

const CHUNK = 2000;

function readInWorker(file: File): Promise<AnkiPackage> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("../lib/apkg-worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (
      event: MessageEvent<{ ok: boolean; result?: AnkiPackage; error?: string }>,
    ) => {
      worker.terminate();
      if (event.data.ok && event.data.result) resolve(event.data.result);
      else
        reject(event.data.error === "not-anki" ? new NotAnkiError() : new Error(event.data.error));
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message));
    };
    void file
      .arrayBuffer()
      .then((bytes) =>
        worker.postMessage({ bytes, wasmUrl: new URL(wasmUrl, location.href).href }, [bytes]),
      );
  });
}

/** Maps Anki deck paths onto decks here, reusing a deck when the same path already exists. */
async function prepareDecks(paths: Map<number, string[]>, now: number) {
  const existing = await listDecks();
  const byPath = new Map(
    existing.map((deck) => [
      [...ancestors(existing, deck.id).map((d) => d.name), deck.name].join("\u001f"),
      deck.id,
    ]),
  );
  const created: Deck[] = [];
  const idFor = new Map<number, string>();
  for (const [ankiId, path] of paths) {
    let parentId: string | null = null;
    path.forEach((name, depth) => {
      const key = path.slice(0, depth + 1).join("\u001f");
      let id = byPath.get(key);
      if (!id) {
        const deck: Deck = {
          ...newRecordFields(now),
          name: name.trim() || "Anki",
          description: "",
          parentId,
          frontLang: null,
          backLang: null,
          autoSpeak: false,
          typeAnswer: false,
        };
        created.push(deck);
        byPath.set(key, deck.id);
        id = deck.id;
      }
      parentId = id;
    });
    if (parentId) idFor.set(ankiId, parentId);
  }
  return { created, idFor };
}

const STATE_BEFORE: Record<number, ReviewLog["stateBefore"]> = {
  0: CardState.Learning,
  1: CardState.Review,
  2: CardState.Relearning,
};

/**
 * Imports an Anki package: decks keep their hierarchy, notes become simple cards (cloze notes
 * become "sentence with ____"), the first image of a note is kept, and, if asked, review
 * progress, suspensions and review history carry over.
 */
export async function importAnkiPackage(
  file: File,
  options: { keepProgress: boolean },
  onProgress: (progress: ImportProgress) => void,
): Promise<ImportResult> {
  onProgress({ stage: "reading" });
  const pkg = await readInWorker(file);
  const now = Date.now();

  const cardsByNote = new Map<number, AnkiCard[]>();
  for (const card of pkg.cards)
    cardsByNote.set(card.noteId, [...(cardsByNote.get(card.noteId) ?? []), card]);

  // Work out each note's content first, so only images that are actually used get processed.
  const plans = pkg.notes.flatMap((note) => {
    const ankiCards = (cardsByNote.get(note.id) ?? []).sort((a, b) => a.ord - b.ord);
    const firstCard = ankiCards[0];
    if (!firstCard) return [];
    const type = pkg.noteTypes[note.noteTypeId] ?? { kind: "standard" as const, templateCount: 1 };
    const [first = "", second = "", ...rest] = note.fields;
    const content =
      type.kind === "cloze"
        ? clozeToCard(first, second)
        : {
            front: htmlToText(first),
            back: htmlToText(second),
            description: rest.map(htmlToText).filter(Boolean).join("\n"),
          };
    const image = note.fields.map(firstImage).find(Boolean) ?? null;
    if (!content.front && !content.back && !image) return [];
    const reversed =
      type.kind === "standard" &&
      type.templateCount >= 2 &&
      ankiCards.some((card) => card.ord === 1);
    const cardFor = (ordinal: number) =>
      ankiCards.find((card) => card.ord === ordinal) ?? (ordinal === 0 ? firstCard : null);
    return [{ note, content, image, reversed, cardFor, deckAnkiId: firstCard.deckId }];
  });

  const usedPaths = new Map<number, string[]>();
  for (const plan of plans) usedPaths.set(plan.deckAnkiId, pkg.decks[plan.deckAnkiId] ?? ["Anki"]);
  const { created: newDecks, idFor: deckIdFor } = await prepareDecks(usedPaths, now);

  const imageNames = [...new Set(plans.flatMap((plan) => (plan.image ? [plan.image] : [])))];
  const imageIds = new Map<string, string>();
  for (const [index, name] of imageNames.entries()) {
    onProgress({ stage: "images", done: index, total: imageNames.length });
    const bytes = pkg.media[name];
    const mime = imageMime(name);
    if (!bytes || !mime) continue;
    try {
      imageIds.set(name, await saveImage(new Blob([bytes as BlobPart], { type: mime })));
    } catch {
      // An unreadable image is skipped; the card is still imported.
    }
  }

  onProgress({ stage: "saving" });
  const notes: Note[] = [];
  const cards: Card[] = [];
  const cardIdFor = new Map<number, string>();
  for (const plan of plans) {
    const created = plan.note.id > 0 && plan.note.id < now ? plan.note.id : now;
    const noteTypeId = noteTypeIdFor(plan.reversed);
    const note: Note = {
      ...newRecordFields(now),
      createdAt: created,
      noteTypeId,
      fields: {
        [CardField.Front]: plan.content.front,
        [CardField.Back]: plan.content.back,
        [CardField.Description]: plan.content.description,
        [CardField.Image]: (plan.image && imageIds.get(plan.image)) ?? "",
      },
      tags: plan.note.tags.filter((tag) => tag.toLowerCase() !== "leech" || options.keepProgress),
    };
    notes.push(note);
    const deckId = deckIdFor.get(plan.deckAnkiId);
    if (!deckId) continue;
    for (const ordinal of plan.reversed ? [0, 1] : [0]) {
      const ankiCard = plan.cardFor(ordinal);
      const schedule =
        options.keepProgress && ankiCard
          ? convertSchedule(ankiCard, pkg.created, now)
          : newCardSrs(created);
      const card: Card = {
        ...newRecordFields(now),
        createdAt: created,
        ...schedule,
        noteId: note.id,
        deckId,
        templateIndex: ordinal,
        suspended: options.keepProgress && ankiCard?.queue === -1,
        buriedUntil: null,
      };
      cards.push(card);
      if (ankiCard) cardIdFor.set(ankiCard.id, card.id);
    }
  }

  const reviews: ReviewLog[] = options.keepProgress
    ? pkg.reviews.flatMap((review) => {
        const cardId = cardIdFor.get(review.cardId);
        const stateBefore = STATE_BEFORE[review.type];
        if (!cardId || stateBefore === undefined || review.ease < 1 || review.ease > 4) return [];
        return [
          {
            id: newId(),
            cardId,
            rating: review.ease as Rating,
            reviewedAt: review.id,
            durationMs: Math.min(Math.max(0, review.time), 60_000),
            stateBefore,
            stabilityBefore: 0,
            difficultyBefore: 0,
            // Negative intervals are learning steps in seconds.
            scheduledDaysBefore: Math.max(0, review.lastIvl),
          },
        ];
      })
    : [];

  await db.transaction("rw", db.decks, db.notes, db.cards, db.reviewLogs, async () => {
    await db.decks.bulkAdd(newDecks);
    for (let index = 0; index < notes.length; index += CHUNK)
      await db.notes.bulkAdd(notes.slice(index, index + CHUNK));
    for (let index = 0; index < cards.length; index += CHUNK)
      await db.cards.bulkAdd(cards.slice(index, index + CHUNK));
    for (let index = 0; index < reviews.length; index += CHUNK) {
      await db.reviewLogs.bulkAdd(reviews.slice(index, index + CHUNK));
    }
  });
  // Imported history has old review times, which the regular push would skip.
  if (reviews.length > 0) await resendTable("reviewLogs");
  void requestPersistentStorage();

  return {
    decks: newDecks.length,
    cards: cards.length,
    images: imageIds.size,
    reviews: reviews.length,
  };
}
