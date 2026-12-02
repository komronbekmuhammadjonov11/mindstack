import { z } from "zod";
import { idSchema, syncedFields, timestampSchema } from "../common/index.js";
import { cardStateSchema } from "./card-state-schema.js";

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
  /** Left out of study until turned back on. Defaults keep rows from older clients valid. */
  suspended: z.boolean().default(false),
  /** Hidden from study until this time (the start of the next study day). */
  buriedUntil: timestampSchema.nullable().default(null),
});
export type Card = z.infer<typeof cardSchema>;
