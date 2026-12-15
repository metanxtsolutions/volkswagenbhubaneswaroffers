CREATE TABLE "contact_opt_outs" (
	"phone" text PRIMARY KEY NOT NULL,
	"scope" text DEFAULT 'all' NOT NULL,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lead_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lead_id" uuid NOT NULL,
	"audience" text NOT NULL,
	"recipient" text NOT NULL,
	"template" text NOT NULL,
	"params" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"button_param" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"skip_reason" text,
	"provider_message_id" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_error_code" text,
	"last_error" text,
	"sent_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"read_at" timestamp with time zone,
	"failed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "whatsapp_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"message_id" text,
	"phone" text,
	"status" text,
	"payload" jsonb,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "consent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "consent_wording" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "marketing_opt_in" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "marketing_opt_in_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "lead_notifications" ADD CONSTRAINT "lead_notifications_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lead_notifications_once_idx" ON "lead_notifications" USING btree ("lead_id","audience","recipient","template");--> statement-breakpoint
CREATE INDEX "lead_notifications_message_idx" ON "lead_notifications" USING btree ("provider_message_id");--> statement-breakpoint
CREATE INDEX "lead_notifications_due_idx" ON "lead_notifications" USING btree ("status","next_attempt_at");--> statement-breakpoint
CREATE INDEX "lead_notifications_recipient_idx" ON "lead_notifications" USING btree ("recipient","created_at");--> statement-breakpoint
CREATE INDEX "whatsapp_events_phone_idx" ON "whatsapp_events" USING btree ("phone","received_at");--> statement-breakpoint
CREATE INDEX "whatsapp_events_received_idx" ON "whatsapp_events" USING btree ("received_at");