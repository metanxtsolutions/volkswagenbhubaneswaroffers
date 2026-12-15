CREATE TABLE "deleted_meta_leads" (
	"meta_lead_id" text PRIMARY KEY NOT NULL,
	"lead_code" text NOT NULL,
	"deleted_by" text NOT NULL,
	"deleted_at" timestamp with time zone DEFAULT now() NOT NULL
);
