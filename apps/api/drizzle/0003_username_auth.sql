ALTER TABLE "email_tokens" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "email_tokens" CASCADE;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "username" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "recovery_code_hash" text;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_username_unique" UNIQUE("username");