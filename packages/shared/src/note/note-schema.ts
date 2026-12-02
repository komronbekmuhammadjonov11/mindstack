import { z } from "zod";
import { idSchema, syncedFields } from "../common/index.js";

export const noteSchema = z.object({
  ...syncedFields,
  noteTypeId: idSchema,
  /** Field name → value (HTML). */
  fields: z.record(z.string(), z.string()),
  tags: z.array(z.string().min(1).max(60)),
});
export type Note = z.infer<typeof noteSchema>;
