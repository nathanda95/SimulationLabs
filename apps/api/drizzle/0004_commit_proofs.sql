CREATE TABLE "commit_proofs" (
	"user_id" uuid NOT NULL,
	"node_id" text NOT NULL,
	"sha" text NOT NULL,
	"project_path" text,
	CONSTRAINT "commit_proofs_user_node_unique" UNIQUE("user_id","node_id")
);
--> statement-breakpoint
ALTER TABLE "commit_proofs" ADD CONSTRAINT "commit_proofs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;