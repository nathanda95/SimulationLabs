CREATE TYPE "public"."medal_tier" AS ENUM('bronze', 'silver', 'gold');--> statement-breakpoint
CREATE TYPE "public"."museum_visibility" AS ENUM('private', 'public');--> statement-breakpoint
CREATE TYPE "public"."progress_status" AS ENUM('locked', 'available', 'in_progress', 'completed', 'mastered');--> statement-breakpoint
CREATE TABLE "medals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"experiment_id" text NOT NULL,
	"tier" "medal_tier" NOT NULL,
	"awarded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "medals_user_experiment_tier_unique" UNIQUE("user_id","experiment_id","tier")
);
--> statement-breakpoint
CREATE TABLE "museum_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"experiment_id" text,
	"title" text NOT NULL,
	"visibility" "museum_visibility" DEFAULT 'private' NOT NULL,
	"published_version_id" uuid
);
--> statement-breakpoint
CREATE TABLE "museum_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"preview_asset" text,
	"artifact_ref" text,
	"metadata_json" jsonb NOT NULL,
	CONSTRAINT "museum_versions_item_id_unique" UNIQUE("item_id","id")
);
--> statement-breakpoint
CREATE TABLE "progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"node_id" text NOT NULL,
	"status" "progress_status" NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	CONSTRAINT "progress_user_node_unique" UNIQUE("user_id","node_id")
);
--> statement-breakpoint
CREATE TABLE "research_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"experiment_id" text,
	"title" text NOT NULL,
	"body_md" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reward_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"reward_key" text NOT NULL,
	"xp_delta" integer NOT NULL,
	"source_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reward_events_user_key_unique" UNIQUE("user_id","reward_key")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"display_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "medals" ADD CONSTRAINT "medals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "museum_items" ADD CONSTRAINT "museum_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "museum_items" ADD CONSTRAINT "museum_items_own_published_version_fk" FOREIGN KEY ("id","published_version_id") REFERENCES "public"."museum_versions"("item_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "museum_versions" ADD CONSTRAINT "museum_versions_item_id_museum_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."museum_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress" ADD CONSTRAINT "progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "research_notes" ADD CONSTRAINT "research_notes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reward_events" ADD CONSTRAINT "reward_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;