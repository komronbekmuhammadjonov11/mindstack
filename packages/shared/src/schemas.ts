import { z } from "zod";

export const idSchema = z.uuid();

/** Unix time in milliseconds. */
export const timestampSchema = z.number().int().nonnegative();

/** Fields present on every synced record. */
const syncedFields = {
  id: idSchema,
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  /** Deleted records are kept and marked (a tombstone) so other devices can delete them too. */
  deletedAt: timestampSchema.nullable(),
};

export const deckSchema = z.object({
  ...syncedFields,
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000),
  parentId: idSchema.nullable(),
});
export type Deck = z.infer<typeof deckSchema>;

export const cardTemplateSchema = z.object({
  name: z.string().min(1).max(60),
  front: z.string(),
  back: z.string(),
});
export type CardTemplate = z.infer<typeof cardTemplateSchema>;

export const noteTypeKindSchema = z.enum(["standard", "cloze"]);
export type NoteTypeKind = z.infer<typeof noteTypeKindSchema>;

export const noteTypeSchema = z.object({
  ...syncedFields,
  name: z.string().trim().min(1).max(120),
  kind: noteTypeKindSchema,
  fields: z.array(z.string().min(1).max(60)).min(1),
  templates: z.array(cardTemplateSchema).min(1),
  css: z.string(),
});
export type NoteType = z.infer<typeof noteTypeSchema>;

export const noteSchema = z.object({
  ...syncedFields,
  noteTypeId: idSchema,
  /** Field name → value (HTML). */
  fields: z.record(z.string(), z.string()),
  tags: z.array(z.string().min(1).max(60)),
});
export type Note = z.infer<typeof noteSchema>;

/** Same values as ts-fsrs: stored as numbers in the database. */
export const CardState = { New: 0, Learning: 1, Review: 2, Relearning: 3 } as const;
export type CardState = (typeof CardState)[keyof typeof CardState];
export const cardStateSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

export const Rating = { Again: 1, Hard: 2, Good: 3, Easy: 4 } as const;
export type Rating = (typeof Rating)[keyof typeof Rating];
export const ratingSchema = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);

/** A card's scheduling state (FSRS). */
export const cardSrsSchema = z.object({
  due: timestampSchema,
  stability: z.number().nonnegative(),
  difficulty: z.number().nonnegative(),
  scheduledDays: z.number().int().nonnegative(),
  learningSteps: z.number().int().nonnegative(),
  reps: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  state: cardStateSchema,
  lastReview: timestampSchema.nullable(),
});
export type CardSrs = z.infer<typeof cardSrsSchema>;

export const cardSchema = z.object({
  ...syncedFields,
  ...cardSrsSchema.shape,
  noteId: idSchema,
  deckId: idSchema,
  /** Index of the template within the note type. */
  templateIndex: z.number().int().nonnegative(),
});
export type Card = z.infer<typeof cardSchema>;

/** Append-only: never modified after it is written. */
export const reviewLogSchema = z.object({
  id: idSchema,
  cardId: idSchema,
  rating: ratingSchema,
  /** When the answer was given. */
  reviewedAt: timestampSchema,
  /** Time spent answering, in milliseconds. */
  durationMs: z.number().int().nonnegative(),
  /** State before the answer, so history can be replayed. */
  stateBefore: cardStateSchema,
  stabilityBefore: z.number().nonnegative(),
  difficultyBefore: z.number().nonnegative(),
  scheduledDaysBefore: z.number().int().nonnegative(),
});
export type ReviewLog = z.infer<typeof reviewLogSchema>;
