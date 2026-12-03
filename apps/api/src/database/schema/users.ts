import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  /** Lowercased. Null for accounts that only sign in through Google or Telegram. */
  username: text("username").unique(),
  /** Lowercased, from Google. Links a later Google sign-in to the same account. */
  email: text("email").unique(),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  /** Null for accounts that only sign in through Google or Telegram. */
  passwordHash: text("password_hash"),
  /** SHA-256 of the recovery code that can set a new password. Null without a password. */
  recoveryCodeHash: text("recovery_code_hash"),
  displayName: text("display_name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
