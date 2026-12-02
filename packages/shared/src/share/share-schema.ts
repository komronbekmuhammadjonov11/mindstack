import { z } from "zod";
import { idSchema } from "../common/index.js";
import { mediaIdSchema } from "../media/index.js";
import { MAX_SHARED_NOTES, type ShareDeckInput } from "./share.js";

const text = z.string().max(5000);

export const shareDeckInputSchema = z.object({
  deckId: idSchema,
  title: z.string().trim().min(1).max(120),
  notes: z
    .array(
      z.object({
        front: text,
        back: text,
        description: text,
        imageId: mediaIdSchema.nullable(),
        reversed: z.boolean(),
      }),
    )
    .min(1)
    .max(MAX_SHARED_NOTES),
}) satisfies z.ZodType<ShareDeckInput>;

/** Links use a short random code instead of an ID. */
export const shareSlugSchema = z.string().regex(/^[A-Za-z0-9]{10}$/);
