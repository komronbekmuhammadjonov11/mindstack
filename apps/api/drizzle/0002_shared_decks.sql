CREATE TABLE "shared_decks" (
	"id" uuid PRIMARY KEY NOT NULL,
	"owner_id" uuid NOT NULL,
	"deck_id" text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"note_count" integer NOT NULL,
	"notes" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shared_decks_slug_unique" UNIQUE("slug"),
	CONSTRAINT "shared_decks_owner_id_deck_id_unique" UNIQUE("owner_id","deck_id")
);
--> statement-breakpoint
ALTER TABLE "shared_decks" ADD CONSTRAINT "shared_decks_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;