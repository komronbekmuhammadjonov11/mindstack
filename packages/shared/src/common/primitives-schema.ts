import { z } from "zod";

export const idSchema = z.uuid();

/** Unix time in milliseconds. */
export const timestampSchema = z.number().int().nonnegative();

/** Fields present on every synced record. Spread into an entity's `z.object`. */
export const syncedFields = {
  id: idSchema,
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
  /** Deleted records are kept and marked (a tombstone) so other devices can delete them too. */
  deletedAt: timestampSchema.nullable(),
};
