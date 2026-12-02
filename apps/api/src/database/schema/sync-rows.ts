import {
  bigint,
  index,
  jsonb,
  pgSequence,
  pgTable,
  primaryKey,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./users.js";

/** Every accepted change takes the next number, so a client can ask for "everything after N". */
export const syncSeq = pgSequence("sync_seq");

/**
 * The server copy of each user's synced data: one row per client record, stored as validated
 * JSON. The app is local-first, so the server's job is to merge and hand out changes, not to
 * query inside them; keeping one generic table means new client fields need no migration here.
 */
export const syncRows = pgTable(
  "sync_rows",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    table: text("table").notNull(),
    id: text("id").notNull(),
    data: jsonb("data").notNull(),
    /** The client's last-modified time (ms). The newest write wins. */
    version: bigint("version", { mode: "number" }).notNull(),
    serverSeq: bigint("server_seq", { mode: "bigint" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.table, table.id] }),
    index().on(table.userId, table.serverSeq),
  ],
);
