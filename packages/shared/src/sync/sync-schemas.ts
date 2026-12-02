import { z } from "zod";
import { cardSchema } from "../card/index.js";
import { deckConfigSchema, deckSchema } from "../deck/index.js";
import { mediaRecordSchema } from "../media/index.js";
import { noteSchema } from "../note/index.js";
import { reviewLogSchema } from "../review/index.js";
import { MAX_PUSH_ROWS, SYNC_TABLES, type SyncTable } from "./sync-protocol.js";

/** How each table's rows are validated on the server. */
export const SYNC_ROW_SCHEMAS = {
  decks: deckSchema,
  deckConfigs: deckConfigSchema,
  notes: noteSchema,
  cards: cardSchema,
  reviewLogs: reviewLogSchema,
  media: mediaRecordSchema,
} satisfies Record<SyncTable, z.ZodType>;

export const syncChangeSchema = z.object({
  table: z.enum(SYNC_TABLES),
  row: z.record(z.string(), z.unknown()),
});

export const pushRequestSchema = z.object({
  changes: z.array(syncChangeSchema).max(MAX_PUSH_ROWS),
});
export type PushRequest = z.infer<typeof pushRequestSchema>;

export const pullQuerySchema = z.object({
  /** The `cursor` from the previous pull, or "0" for everything. */
  cursor: z
    .string()
    .regex(/^\d{1,19}$/)
    .default("0"),
});
