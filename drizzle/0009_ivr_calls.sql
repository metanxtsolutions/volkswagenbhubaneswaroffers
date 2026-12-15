CREATE TABLE "ivr_calls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"line" text NOT NULL,
	"direction" text DEFAULT 'inbound' NOT NULL,
	"provider_call_id" text,
	"started_at" timestamp with time zone NOT NULL,
	"caller_phone" text NOT NULL,
	"ivr_number" text,
	"menu_key" text,
	"location_slug" text,
	"location_name" text,
	"agent_phone" text,
	"status" text NOT NULL,
	"provider_status" text,
	"duration_sec" integer,
	"talk_sec" integer,
	"recording_url" text,
	"lead_id" uuid,
	"source" text NOT NULL,
	"placed_by" text,
	"raw" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ivr_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"line" text,
	"result" text NOT NULL,
	"call_id" uuid,
	"payload" jsonb,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ivr_sync_state" (
	"line" text PRIMARY KEY NOT NULL,
	"last_run_at" timestamp with time zone NOT NULL,
	"last_ok_at" timestamp with time zone,
	"last_error" text
);
--> statement-breakpoint
DROP INDEX "lead_notifications_once_idx";--> statement-breakpoint
ALTER TABLE "lead_notifications" ADD COLUMN "ivr_call_id" uuid;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "ivr_calls" ADD CONSTRAINT "ivr_calls_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ivr_calls_provider_idx" ON "ivr_calls" USING btree ("line","provider_call_id") WHERE "ivr_calls"."provider_call_id" is not null;--> statement-breakpoint
CREATE INDEX "ivr_calls_started_idx" ON "ivr_calls" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "ivr_calls_caller_idx" ON "ivr_calls" USING btree ("caller_phone","started_at");--> statement-breakpoint
CREATE INDEX "ivr_calls_lead_idx" ON "ivr_calls" USING btree ("lead_id","started_at");--> statement-breakpoint
CREATE INDEX "ivr_calls_line_status_idx" ON "ivr_calls" USING btree ("line","status","started_at");--> statement-breakpoint
CREATE INDEX "ivr_events_received_idx" ON "ivr_events" USING btree ("received_at");--> statement-breakpoint
ALTER TABLE "lead_notifications" ADD CONSTRAINT "lead_notifications_ivr_call_id_ivr_calls_id_fk" FOREIGN KEY ("ivr_call_id") REFERENCES "public"."ivr_calls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lead_notifications_call_idx" ON "lead_notifications" USING btree ("ivr_call_id","recipient") WHERE "lead_notifications"."ivr_call_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "lead_notifications_once_idx" ON "lead_notifications" USING btree ("lead_id","audience","recipient","template") WHERE "lead_notifications"."ivr_call_id" is null;