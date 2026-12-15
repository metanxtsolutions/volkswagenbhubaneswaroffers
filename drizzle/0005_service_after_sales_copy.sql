-- Service and after-sales corrections: service number, bodyshop wording and the Arambagh spelling.
-- Every update is limited to the seeded text it replaces, so anything edited in Admin is left alone.

-- Service line: the four workshops and the settings default move to +91 91477 67545.
UPDATE "locations" SET "phone" = '+91 91477 67545' WHERE "type" = 'workshop' AND "phone" = '+91 91474 14546';
--> statement-breakpoint
UPDATE "settings" SET "value" = jsonb_set("value", '{servicePhone}', '"+91 91477 67545"') WHERE "key" = 'site' AND "value"->>'servicePhone' = '+91 91474 14546';
--> statement-breakpoint
UPDATE "seo_pages" SET "description" = replace("description", '+91 91474 14546', '+91 91477 67545') WHERE "path" = '/contact' AND "description" LIKE '%+91 91474 14546%';
--> statement-breakpoint

-- Bodyshop: remove the claim from the service page search description and the About page.
UPDATE "seo_pages" SET "description" = $seo$Book a TATA car service at OSL Future workshops in Arupota, Barrackpore, Baidyabati and Arambagh: periodic maintenance, repairs and genuine parts.$seo$ WHERE "path" = '/service' AND "description" = $seo$Book a TATA car service at OSL Future workshops in Arupota, Titagarh, Baidyabati and Arambagh: maintenance, repairs, bodyshop and genuine parts.$seo$;
--> statement-breakpoint
UPDATE "settings" SET "value" = replace("value"::text, 'periodic maintenance, repairs and bodyshop services at our workshops.', 'periodic maintenance and repairs at our workshops.')::jsonb WHERE "key" = 'about' AND "value"::text LIKE '%periodic maintenance, repairs and bodyshop services at our workshops.%';
--> statement-breakpoint

-- Spelling: "Arambag" becomes "Arambagh" for the showroom (the slug stays, so its URL is unchanged).
UPDATE "locations" SET
  "name" = regexp_replace("name", 'Arambag([^h]|$)', 'Arambagh\1', 'g'),
  "locality" = regexp_replace("locality", 'Arambag([^h]|$)', 'Arambagh\1', 'g'),
  "seo_title" = regexp_replace("seo_title", 'Arambag([^h]|$)', 'Arambagh\1', 'g'),
  "seo_description" = regexp_replace("seo_description", 'Arambag([^h]|$)', 'Arambagh\1', 'g'),
  "description" = regexp_replace("description", 'Arambag([^h]|$)', 'Arambagh\1', 'g'),
  "local_info" = regexp_replace("local_info", 'Arambag([^h]|$)', 'Arambagh\1', 'g')
WHERE "slug" IN ('tata-showroom-arambag', 'tata-workshop-arambagh');
