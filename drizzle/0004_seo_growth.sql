ALTER TABLE "leads" ADD COLUMN "channel" text;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "review_url" text;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "areas_served" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "local_info" text DEFAULT '' NOT NULL;--> statement-breakpoint
CREATE INDEX "leads_channel_idx" ON "leads" USING btree ("channel","created_at");--> statement-breakpoint
-- Shorter search title for the Sierra launch post (its headline is 70 characters). Applies only while no title is set in Admin.
UPDATE "posts" SET "seo_title" = $seo$Tata Sierra Is Back: Engines & Features | OSL Future$seo$ WHERE "slug" = 'tata-sierra-returns-engines-features' AND ("seo_title" IS NULL OR "seo_title" = '');
