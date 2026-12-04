ALTER TABLE "museum_items" ADD COLUMN "tags" text[] DEFAULT ARRAY[]::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "museum_versions" ADD COLUMN "sequence" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "museum_versions" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
WITH ranked AS (
  SELECT id, row_number() OVER (PARTITION BY item_id ORDER BY id DESC) AS sequence
  FROM museum_versions
)
UPDATE museum_versions AS version
SET sequence = ranked.sequence,
    created_at = item.created_at,
    metadata_json = version.metadata_json || jsonb_build_object(
      'title', item.title, 'description', item.description, 'tags', item.tags
    )
FROM ranked, museum_items AS item
WHERE version.id = ranked.id AND item.id = version.item_id;--> statement-breakpoint
INSERT INTO museum_versions (item_id, created_at, metadata_json)
SELECT item.id, item.created_at,
       jsonb_build_object('title', item.title, 'description', item.description, 'tags', item.tags)
FROM museum_items AS item
WHERE NOT EXISTS (SELECT 1 FROM museum_versions AS version WHERE version.item_id = item.id);--> statement-breakpoint
ALTER TABLE "museum_versions" ADD CONSTRAINT "museum_versions_sequence_unique" UNIQUE("item_id","sequence");
