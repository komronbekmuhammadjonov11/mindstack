import {
  MAX_PULL_ROWS,
  type PullResponse,
  type PushResponse,
  rowVersion,
  SYNC_ROW_SCHEMAS,
  type SyncChange,
  type SyncTable,
} from "@flashcard/shared";
import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, gt, lt, sql } from "drizzle-orm";
import { type Database, DB } from "../../database/database-module.js";
import { syncRows } from "../../database/schema/index.js";

interface ValidRow {
  table: SyncTable;
  id: string;
  data: Record<string, unknown>;
  version: number;
}

@Injectable()
export class SyncService {
  constructor(@Inject(DB) private readonly db: Database) {}

  /**
   * Stores the client's changes. Each row is kept only if it is newer than the server's copy
   * (last write wins), and every stored row takes the next server sequence number.
   */
  async push(userId: string, changes: SyncChange[]): Promise<PushResponse> {
    const rejected: PushResponse["rejected"] = [];
    // Within one batch the newest version of a row wins; Postgres cannot upsert a row twice in one statement.
    const latest = new Map<string, ValidRow>();
    for (const change of changes) {
      const result = SYNC_ROW_SCHEMAS[change.table].safeParse(change.row);
      if (!result.success) {
        const id = typeof change.row.id === "string" ? change.row.id : null;
        rejected.push({
          table: change.table,
          id,
          issues: result.error.issues.map((issue) => issue.message),
        });
        continue;
      }
      const data = result.data as Record<string, unknown> & { id: string };
      const row = {
        table: change.table,
        id: data.id,
        data,
        version: rowVersion(change.table, data),
      };
      const key = `${row.table}:${row.id}`;
      const current = latest.get(key);
      if (!current || current.version < row.version) latest.set(key, row);
    }
    if (latest.size === 0) return { applied: 0, rejected };

    const applied = await this.db.transaction(async (tx) => {
      // One push at a time per user, so each user's rows become visible in sequence order and a
      // pull can never skip past a row that is still being written.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`);
      const written = await tx
        .insert(syncRows)
        .values(
          [...latest.values()].map((row) => ({
            userId,
            table: row.table,
            id: row.id,
            data: row.data,
            version: row.version,
            serverSeq: sql`nextval('sync_seq')`,
          })),
        )
        .onConflictDoUpdate({
          target: [syncRows.userId, syncRows.table, syncRows.id],
          set: {
            data: sql`excluded.data`,
            version: sql`excluded.version`,
            serverSeq: sql`excluded.server_seq`,
          },
          setWhere: lt(syncRows.version, sql`excluded.version`),
        })
        .returning({ id: syncRows.id });
      return written.length;
    });
    return { applied, rejected };
  }

  /** Changes after `cursor`, oldest first, in pages. */
  async pull(userId: string, cursor: string): Promise<PullResponse> {
    const rows = await this.db
      .select({ table: syncRows.table, data: syncRows.data, serverSeq: syncRows.serverSeq })
      .from(syncRows)
      .where(and(eq(syncRows.userId, userId), gt(syncRows.serverSeq, BigInt(cursor))))
      .orderBy(asc(syncRows.serverSeq))
      .limit(MAX_PULL_ROWS + 1);
    const page = rows.slice(0, MAX_PULL_ROWS);
    return {
      changes: page.map((row) => ({
        table: row.table as SyncTable,
        row: row.data as Record<string, unknown>,
      })),
      cursor: String(page.at(-1)?.serverSeq ?? cursor),
      hasMore: rows.length > MAX_PULL_ROWS,
    };
  }
}
