ALTER TABLE "locations" ALTER COLUMN "city" SET DEFAULT 'Bhubaneswar';--> statement-breakpoint
ALTER TABLE "locations" ALTER COLUMN "state" SET DEFAULT 'Odisha';--> statement-breakpoint
ALTER TABLE "posts" ALTER COLUMN "author" SET DEFAULT 'Volkswagen Bhubaneswar';--> statement-breakpoint
ALTER TABLE "vehicles" ALTER COLUMN "accent_color" SET DEFAULT '#001E50';--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "design_lines" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "seating_options" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "is_cbu" boolean DEFAULT false NOT NULL;