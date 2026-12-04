CREATE TABLE "museum_shares" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"version_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "museum_shares_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "museum_shares" ADD CONSTRAINT "museum_shares_own_version_fk" FOREIGN KEY ("item_id","version_id") REFERENCES "public"."museum_versions"("item_id","id") ON DELETE cascade ON UPDATE no action;