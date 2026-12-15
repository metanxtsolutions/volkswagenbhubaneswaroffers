ALTER TABLE "leads" ADD COLUMN "meta_lead_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "leads_meta_lead_idx" ON "leads" USING btree ("meta_lead_id");