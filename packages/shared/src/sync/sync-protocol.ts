// Plain types and constants only: the web app's sync engine imports these, and zod must stay out
// of its bundle.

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

/** A row and its last-modified time. Review logs never change, so their review time is used. */
export function rowVersion(table: SyncTable, row: Record<string, unknown>): number {
  const value = table === "reviewLogs" ? row.reviewedAt : row.updatedAt;
  return typeof value === "number" ? value : 0;
}

export const MAX_PUSH_ROWS = 500;
export const MAX_PULL_ROWS = 1000;

export interface SyncChange {
  table: SyncTable;
  row: Record<string, unknown>;
}

export interface PushResponse {
  /** How many rows changed on the server; older or identical versions are ignored. */
  applied: number;
  /**
   * Rows that failed validation. The rest of the batch is still applied, so one bad row does
   * not block syncing everything else.
   */
  rejected: { table: SyncTable; id: string | null; issues: string[] }[];
}

export interface PullResponse {
  changes: SyncChange[];
  /** Pass this to the next pull. Opaque to clients; a decimal string because it can exceed 2^53. */
  cursor: string;
  hasMore: boolean;
}
