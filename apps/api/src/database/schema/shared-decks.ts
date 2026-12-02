import type { SharedNote } from "@flashcard/shared";
import { integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { users } from "./users.js";

/**
 * A deck shared by link: a copy of its notes taken when the owner shares it, so the link shows
 * the same cards until the owner shares again. Images are copied next to it in storage.
 */
export const sharedDecks = pgTable(
  "shared_decks",
  {
    id: uuid("id").primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** The owner's deck on their devices; one link per deck. */
    deckId: text("deck_id").notNull(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    noteCount: integer("note_count").notNull(),
    notes: jsonb("notes").$type<SharedNote[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // The unique index also serves lookups by owner.
  (table) => [unique().on(table.ownerId, table.deckId)],
);
