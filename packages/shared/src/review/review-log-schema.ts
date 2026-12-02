import { z } from "zod";
import { cardStateSchema } from "../card/index.js";
import { idSchema, timestampSchema } from "../common/index.js";
import { ratingSchema } from "./rating-schema.js";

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
