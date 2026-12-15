ALTER TABLE "leads" ADD COLUMN "follow_up_on" date;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "visit_on" date;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "variant" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "exchange_car" boolean;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "last_remark" text;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "last_remark_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "last_remark_by" text;--> statement-breakpoint
CREATE INDEX "leads_follow_up_idx" ON "leads" USING btree ("follow_up_on");--> statement-breakpoint
-- Each lead's latest note from the lead page becomes its last remark, as if logged with the new follow-up panel.
UPDATE "leads" AS l SET "last_remark" = n.remark, "last_remark_at" = n.at, "last_remark_by" = n.by
FROM (
  SELECT DISTINCT ON (x.id) x.id, substr(h->>'action', 7) AS remark, (h->>'at')::timestamptz AS at, h->>'by' AS by
  FROM "leads" AS x, jsonb_array_elements(x."history") AS h
  WHERE h->>'action' LIKE 'Note: %'
  ORDER BY x.id, (h->>'at')::timestamptz DESC
) AS n
WHERE n.id = l."id";
