CREATE TABLE "banners" (
	"id" serial PRIMARY KEY NOT NULL,
	"eyebrow" text DEFAULT '' NOT NULL,
	"title" text NOT NULL,
	"subtitle" text DEFAULT '' NOT NULL,
	"image" text,
	"mobile_image" text,
	"vehicle_slug" text,
	"cta_label" text DEFAULT 'Explore' NOT NULL,
	"cta_href" text DEFAULT '/cars' NOT NULL,
	"secondary_cta_label" text,
	"secondary_cta_href" text,
	"theme" text DEFAULT 'dark' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"starts_at" date,
	"ends_at" date,
	"sort_order" integer DEFAULT 100 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lead_counters" (
	"period" text PRIMARY KEY NOT NULL,
	"value" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lead_code" text NOT NULL,
	"enquiry_type" text NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"vehicle_slug" text,
	"vehicle_name" text,
	"location_slug" text,
	"location_name" text,
	"preferred_date" date,
	"preferred_time" text,
	"registration_number" text,
	"service_type" text,
	"offer_slug" text,
	"message" text,
	"consent" boolean DEFAULT false NOT NULL,
	"source_page" text,
	"form_id" text,
	"campaign_name" text,
	"utm_source" text,
	"utm_medium" text,
	"utm_campaign" text,
	"utm_term" text,
	"utm_content" text,
	"gclid" text,
	"fbclid" text,
	"referrer" text,
	"landing_page" text,
	"first_touch" jsonb,
	"status" text DEFAULT 'new' NOT NULL,
	"assigned_to" text,
	"notes" text,
	"history" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notified" boolean DEFAULT false NOT NULL,
	"ip_hash" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "leads_lead_code_unique" UNIQUE("lead_code")
);
--> statement-breakpoint
CREATE TABLE "locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"address_line" text DEFAULT '' NOT NULL,
	"locality" text DEFAULT '' NOT NULL,
	"city" text DEFAULT 'Kolkata' NOT NULL,
	"state" text DEFAULT 'West Bengal' NOT NULL,
	"pincode" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"whatsapp" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"hours" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"facilities" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"latitude" text,
	"longitude" text,
	"maps_url" text,
	"image" text,
	"is_verified" boolean DEFAULT false NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 100 NOT NULL,
	"seo_title" text,
	"seo_description" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "locations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "offers" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"subtitle" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"offer_type" text DEFAULT 'dealership' NOT NULL,
	"vehicle_slugs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"banner_image" text,
	"valid_from" date NOT NULL,
	"valid_to" date NOT NULL,
	"terms" text DEFAULT '' NOT NULL,
	"cta_label" text DEFAULT 'Enquire Now' NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"is_verified" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 100 NOT NULL,
	"seo_title" text,
	"seo_description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "offers_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"excerpt" text DEFAULT '' NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"cover_image" text,
	"category" text DEFAULT 'News' NOT NULL,
	"author" text DEFAULT 'OSL Future' NOT NULL,
	"source_url" text,
	"is_published" boolean DEFAULT false NOT NULL,
	"published_at" date,
	"seo_title" text,
	"seo_description" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "posts_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "seo_pages" (
	"id" serial PRIMARY KEY NOT NULL,
	"path" text NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"og_image" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "testimonials" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_name" text NOT NULL,
	"locality" text DEFAULT '' NOT NULL,
	"vehicle" text DEFAULT '' NOT NULL,
	"quote" text NOT NULL,
	"rating" integer,
	"has_consent" boolean DEFAULT false NOT NULL,
	"is_published" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 100 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text DEFAULT 'marketing' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"short_name" text NOT NULL,
	"tagline" text DEFAULT '' NOT NULL,
	"short_description" text DEFAULT '' NOT NULL,
	"overview" text DEFAULT '' NOT NULL,
	"category" text NOT NULL,
	"body_type" text NOT NULL,
	"silhouette" text DEFAULT 'suv' NOT NULL,
	"accent_color" text DEFAULT '#1E50A2' NOT NULL,
	"fuel_types" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"transmissions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"seating" text DEFAULT '' NOT NULL,
	"is_electric" boolean DEFAULT false NOT NULL,
	"starting_price" integer,
	"price_label" text DEFAULT 'Starting from' NOT NULL,
	"price_note" text DEFAULT '' NOT NULL,
	"price_source_url" text,
	"price_verified_at" date,
	"highlights" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"key_features" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"powertrains" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"safety" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"technology" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"specs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"variants" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"colours" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"faqs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"ev" jsonb,
	"hero_image" text,
	"card_image" text,
	"exterior_gallery" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"interior_gallery" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"source_url" text,
	"is_published" boolean DEFAULT true NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"is_new_launch" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 100 NOT NULL,
	"seo_title" text,
	"seo_description" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE INDEX "leads_created_idx" ON "leads" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "leads_status_idx" ON "leads" USING btree ("status");--> statement-breakpoint
CREATE INDEX "leads_type_idx" ON "leads" USING btree ("enquiry_type");--> statement-breakpoint
CREATE INDEX "leads_ip_idx" ON "leads" USING btree ("ip_hash","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "seo_pages_path_idx" ON "seo_pages" USING btree ("path");--> statement-breakpoint
CREATE INDEX "vehicles_category_idx" ON "vehicles" USING btree ("category");