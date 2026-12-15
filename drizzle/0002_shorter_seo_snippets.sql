-- Shorter search snippets. Each update applies only where the text is still the original seeded default,
-- so titles and descriptions edited in Admin are left alone.
UPDATE "seo_pages" SET "title" = $seo$TATA Showroom in Kolkata | OSL Future, Authorised Dealer$seo$ WHERE "path" = '/' AND "title" = $seo$TATA Motors Showroom in Kolkata | TATA OSL Future, Authorised Dealer$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "description" = $seo$Authorised TATA Motors dealer with 5 showrooms and 4 service centres across Kolkata, North 24 Parganas and Hooghly. Explore cars, prices and test drives.$seo$ WHERE "path" = '/' AND "description" = $seo$TATA OSL Future is an authorised TATA Motors dealer in Kolkata. Explore Nexon, Punch, Harrier, Safari, Sierra, Aeris and Tata.ev cars, book a test drive or a service.$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "title" = $seo$TATA Cars in Kolkata: All Models & Prices | OSL Future$seo$ WHERE "path" = '/cars' AND "title" = $seo$TATA Cars in Kolkata: All Models, Prices & Features | TATA OSL Future$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "title" = $seo$TATA EV Showroom in Kolkata: Nexon.ev, Punch.ev | OSL Future$seo$ WHERE "path" = '/electric-vehicles' AND "title" = $seo$TATA EV Showroom in Kolkata | Nexon.ev, Punch.ev, Curvv.ev | OSL Future$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "title" = $seo$TATA Car Service Centre in Kolkata | OSL Future$seo$ WHERE "path" = '/service' AND "title" = $seo$TATA Car Service Centre in Kolkata | Book a Service | OSL Future$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "description" = $seo$Book a TATA car service at OSL Future workshops in Arupota, Titagarh, Baidyabati and Arambagh: maintenance, repairs, bodyshop and genuine parts.$seo$ WHERE "path" = '/service' AND "description" = $seo$Book periodic maintenance, repairs and bodyshop services for your TATA car at OSL Future workshops in Kolkata. Genuine TATA parts.$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "title" = $seo$TATA Showrooms & Workshops in Kolkata | OSL Future$seo$ WHERE "path" = '/locations' AND "title" = $seo$TATA Showroom & Service Centre Locations in Kolkata | OSL Future$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "description" = $seo$Find OSL Future's 5 TATA showrooms and 4 service centres in Kolkata, North 24 Parganas and Hooghly, with addresses, phone numbers and directions.$seo$ WHERE "path" = '/locations' AND "description" = $seo$Find TATA OSL Future showrooms and workshops in Kolkata: Beleghata showroom, Arupota and Titagarh workshops. Get directions and contact details.$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "description" = $seo$Current TATA car offers in Kolkata from OSL Future, verified and dated. Ask about exchange, finance and corporate schemes for the model you want.$seo$ WHERE "path" = '/offers' AND "description" = $seo$Current verified offers, exchange benefits and finance schemes on TATA cars at OSL Future, Kolkata.$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "description" = $seo$Contact TATA OSL Future: sales +91 91474 16536, service +91 91474 14546, WhatsApp and email, with showrooms across Kolkata and Hooghly.$seo$ WHERE "path" = '/contact' AND "description" = $seo$Call, WhatsApp or send an enquiry to TATA OSL Future for new cars, test drives and service in Kolkata.$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "description" = $seo$TATA launches, prices and ownership news for Kolkata buyers from OSL Future: new models, Tata.ev updates, safety ratings and service advice.$seo$ WHERE "path" = '/news' AND "description" = $seo$Latest TATA Motors and Tata.ev launches, updates and ownership guides from OSL Future, Kolkata.$seo$;
--> statement-breakpoint
UPDATE "seo_pages" SET "description" = $seo$Compare TATA cars side by side: engines, EV range, safety ratings, features and ex-showroom prices, then book a test drive at OSL Future, Kolkata.$seo$ WHERE "path" = '/compare' AND "description" = $seo$Compare TATA models side by side: engines, range, safety, features and prices.$seo$;
--> statement-breakpoint
-- Car pages: clear the long generated defaults so the page builds a shorter title and description from the current price.
UPDATE "vehicles" SET "seo_title" = NULL WHERE "seo_title" = "name" || ' Price in Kolkata, Features & Test Drive | TATA OSL Future';
--> statement-breakpoint
UPDATE "vehicles" SET "seo_description" = NULL WHERE "seo_description" = left("name" || ' at TATA OSL Future, Kolkata. ' || "short_description" || ' Request the on-road price or book a test drive.', 300);
--> statement-breakpoint
-- Locations: a shorter brand suffix keeps every title near 60 characters.
UPDATE "locations" SET "seo_title" = 'TATA Service Centre in Barrackpore (Titagarh) | OSL Future' WHERE "slug" = 'tata-workshop-titagarh' AND "seo_title" = 'TATA Car Service Centre in Barrackpore (Titagarh) | TATA OSL Future';
--> statement-breakpoint
UPDATE "locations" SET "seo_title" = replace("seo_title", ' | TATA OSL Future', ' | OSL Future') WHERE "seo_title" LIKE '% | TATA OSL Future';
