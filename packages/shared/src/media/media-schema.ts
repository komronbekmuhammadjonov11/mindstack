import { z } from "zod";
import { timestampSchema } from "../common/index.js";
import type { MediaRecord } from "./media.js";

export const mediaIdSchema = z.string().regex(/^[a-f0-9]{64}$/);

export const mediaRecordSchema = z.object({
  id: mediaIdSchema,
  mime: z.string().regex(/^image\/[a-z0-9.+-]+$/),
  size: z.number().int().positive(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  deletedAt: timestampSchema.nullable(),
}) satisfies z.ZodType<MediaRecord>;
