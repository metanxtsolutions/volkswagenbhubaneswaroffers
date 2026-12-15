ALTER TABLE "leads" ADD COLUMN "utm_id" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "last_touch" jsonb;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "journey" jsonb;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "ad_platform" text;--> statement-breakpoint
CREATE INDEX "leads_ad_platform_idx" ON "leads" USING btree ("ad_platform","created_at");--> statement-breakpoint
-- Existing leads: ad platform from the tags they were saved with (same rules as lib/leads/campaign.ts adPlatform).
UPDATE "leads" SET "ad_platform" = CASE
  WHEN "gclid" IS NOT NULL THEN 'google_ads'
  WHEN lower(coalesce("utm_medium", '')) ~ '^(cpc|ppc|cpm|cpv|paid|paid[-_ ]?(search|social|media)|sem|display|ads?|social[-_ ]?paid)$' THEN CASE
    WHEN lower(coalesce("utm_source", '')) ~ '^(facebook|fb|instagram|ig|meta|messenger|msg|an|audience[-_ ]?network|threads|th)$' THEN 'meta_ads'
    WHEN lower(coalesce("utm_source", '')) ~ '^(google|adwords|google[-_ ]?ads|youtube|yt)$' THEN 'google_ads'
    WHEN "fbclid" IS NOT NULL THEN 'meta_ads'
  END
END
WHERE "ad_platform" IS NULL;
--> statement-breakpoint
UPDATE "leads" SET "channel" = 'paid_social' WHERE "ad_platform" = 'meta_ads' AND "channel" IS DISTINCT FROM 'paid_social';
