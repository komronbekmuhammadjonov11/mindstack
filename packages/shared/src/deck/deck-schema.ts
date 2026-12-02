import { z } from "zod";
import { idSchema, syncedFields } from "../common/index.js";

export const deckSchema = z.object({
  ...syncedFields,
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000),
  parentId: idSchema.nullable(),
  // Study options of this deck. Defaulted so rows from older clients stay valid.
  /** BCP 47 language of the front, for reading aloud, e.g. "en". Null when not set. */
  frontLang: z.string().max(20).nullable().default(null),
  backLang: z.string().max(20).nullable().default(null),
  /** Read the question aloud when a card appears, and the answer when it is shown. */
  autoSpeak: z.boolean().default(false),
  /** Type the answer before seeing it. */
  typeAnswer: z.boolean().default(false),
});
export type Deck = z.infer<typeof deckSchema>;
