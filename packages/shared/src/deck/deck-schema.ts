import { z } from "zod";
import { idSchema, syncedFields } from "../common/index.js";

export const deckSchema = z.object({
  ...syncedFields,
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000),
  parentId: idSchema.nullable(),
});
export type Deck = z.infer<typeof deckSchema>;
