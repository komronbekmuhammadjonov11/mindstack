import { z } from "zod";
import { syncedFields } from "../common/index.js";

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
