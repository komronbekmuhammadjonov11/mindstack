import { z } from "zod";
import { cardSchema } from "../card/index.js";
import { deckConfigSchema, deckSchema } from "../deck/index.js";
import { mediaRecordSchema } from "../media/index.js";
import { noteSchema } from "../note/index.js";
import { reviewLogSchema } from "../review/index.js";

/**
 * The client tables that sync with the server. Names match the client database so rows move
 * between the two unchanged.
 */
export const SYNC_TABLES = [
  "decks",
  "deckConfigs",
  "notes",
  "cards",
  "reviewLogs",
  "media",
] as const;
export type SyncTable = (typeof SYNC_TABLES)[number];

/** How each table's rows are validated on the server. */
export const SYNC_ROW_SCHEMAS = {
  decks: deckSchema,
  deckConfigs: deckConfigSchema,
  notes: noteSchema,
  cards: cardSchema,
  reviewLogs: reviewLogSchema,
  media: mediaRecordSchema,
} satisfies Record<SyncTable, z.ZodType>;

/** A row and its last-modified time. Review logs never change, so their review time is used. */
export function rowVersion(table: SyncTable, row: Record<string, unknown>): number {
  const value = table === "reviewLogs" ? row.reviewedAt : row.updatedAt;
  return typeof value === "number" ? value : 0;
}

export const MAX_PUSH_ROWS = 500;
export const MAX_PULL_ROWS = 1000;

export const syncChangeSchema = z.object({
  table: z.enum(SYNC_TABLES),
  row: z.record(z.string(), z.unknown()),
});
export type SyncChange = z.infer<typeof syncChangeSchema>;

export const pushRequestSchema = z.object({
  changes: z.array(syncChangeSchema).max(MAX_PUSH_ROWS),
});
export type PushRequest = z.infer<typeof pushRequestSchema>;

export interface PushResponse {
  /** How many rows changed on the server; older or identical versions are ignored. */
  applied: number;
  /**
   * Rows that failed validation. The rest of the batch is still applied, so one bad row does
   * not block syncing everything else.
   */
  rejected: { table: SyncTable; id: string | null; issues: string[] }[];
}

export const pullQuerySchema = z.object({
  /** The `cursor` from the previous pull, or "0" for everything. */
  cursor: z
    .string()
    .regex(/^\d{1,19}$/)
    .default("0"),
});

export interface PullResponse {
  changes: SyncChange[];
  /** Pass this to the next pull. Opaque to clients; a decimal string because it can exceed 2^53. */
  cursor: string;
  hasMore: boolean;
}
