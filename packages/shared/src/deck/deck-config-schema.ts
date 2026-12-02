import { z } from "zod";
import { syncedFields } from "../common/index.js";
import type { DeckConfig } from "./deck-config.js";

const stepSchema = z.string().regex(/^\d+[mhd]$/);

export const deckConfigSchema = z.object({
  ...syncedFields,
  newPerDay: z.number().int().min(0).max(9999),
  reviewsPerDay: z.number().int().min(0).max(99999),
  learningSteps: z.array(stepSchema),
  relearningSteps: z.array(stepSchema),
  desiredRetention: z.number().min(0.7).max(0.99),
  maximumInterval: z.number().int().min(1).max(36500),
  burySiblings: z.boolean(),
  // Defaulted so rows from clients that predate the setting stay valid.
  dayStartHour: z.number().int().min(0).max(23).default(4),
}) satisfies z.ZodType<DeckConfig>;
