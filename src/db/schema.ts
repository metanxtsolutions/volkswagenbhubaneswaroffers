import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { AD_PLATFORMS } from "../lib/leads/campaign";
import type { ConversionReport } from "../lib/leads/conversions";
import { LEAD_CHANNELS } from "../lib/leads/channel";

/* ------------------------------------------------------------------ */
/* JSON shapes stored on vehicles                                      */
/* ------------------------------------------------------------------ */

export type ImageRef = { src: string; alt: string };
export type Powertrain = {
  name: string; // e.g. "1.5L Turbo GDi Hyperion"
  fuel: string; // Petrol | Diesel | CNG | Electric
  power?: string; // "160 PS"
  torque?: string; // "255 Nm"
  transmission?: string; // "6AT, 7DCA"
};
export type SpecItem = { group: string; label: string; value: string };
export type Variant = { name: string; highlights?: string };
export type Colour = { name: string; hex?: string };
export type Faq = { q: string; a: string };
export type EvCharging = { method: string; time: string };
export type EvInfo = {
  battery?: string; // "75 kWh"
  range?: string; // "Up to 665 km (ARAI, MIDC P1+P2)"
  realWorldRange?: string;
  charging?: EvCharging[];
  warranty?: string;
  v2l?: string;
  v2v?: string;
};
export type Safety = {
  rating?: string; // "5-Star Bharat NCAP"
  airbags?: string; // "6"
  adas?: string; // "Level 2+ ADAS, 22 features"
  features?: string[];
};

/* ------------------------------------------------------------------ */
/* Tables                                                              */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  phone: text("phone"), // 10-digit mobile the IVR rings for click-to-call from a lead
  role: text("role", { enum: ["admin", "marketing"] }).notNull().default("marketing"),
  active: boolean("active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const vehicles = pgTable(
  "vehicles",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(), // "Volkswagen Taigun"
    shortName: text("short_name").notNull(), // "Taigun"
    tagline: text("tagline").notNull().default(""),
    shortDescription: text("short_description").notNull().default(""),
    overview: text("overview").notNull().default(""),
    category: text("category", { enum: ["suv", "sedan", "performance"] }).notNull(),
    bodyType: text("body_type").notNull(), // "Compact SUV", "Premium sedan"
    silhouette: text("silhouette", {
      enum: ["hatchback", "sedan", "compact-suv", "suv", "coupe-suv", "boxy-suv"],
    })
      .notNull()
      .default("suv"),
    accentColor: text("accent_color").notNull().default("#001E50"),
    fuelTypes: jsonb("fuel_types").$type<string[]>().notNull().default([]),
    transmissions: jsonb("transmissions").$type<string[]>().notNull().default([]),
    seating: text("seating").notNull().default(""),
    isElectric: boolean("is_electric").notNull().default(false),
    /** Design lines offered on the same car, e.g. Virtus "Chrome" and "Sport (GT)". */
    designLines: jsonb("design_lines").$type<string[]>().notNull().default([]),
    /** Seating layouts the buyer chooses between, e.g. Tayron "5 seats", "7 seats". */
    seatingOptions: jsonb("seating_options").$type<string[]>().notNull().default([]),
    /** Imported as a completely built unit (Tiguan R-Line, Golf GTI): affects allocation and waiting-period copy. */
    isCbu: boolean("is_cbu").notNull().default(false),

    startingPrice: integer("starting_price"), // rupees, ex-showroom
    priceLabel: text("price_label").notNull().default("Starting from"),
    priceNote: text("price_note").notNull().default(""),
    priceSourceUrl: text("price_source_url"),
    priceVerifiedAt: date("price_verified_at"),

    highlights: jsonb("highlights").$type<string[]>().notNull().default([]),
    keyFeatures: jsonb("key_features").$type<string[]>().notNull().default([]),
    powertrains: jsonb("powertrains").$type<Powertrain[]>().notNull().default([]),
    safety: jsonb("safety").$type<Safety>().notNull().default({}),
    technology: jsonb("technology").$type<string[]>().notNull().default([]),
    specs: jsonb("specs").$type<SpecItem[]>().notNull().default([]),
    variants: jsonb("variants").$type<Variant[]>().notNull().default([]),
    colours: jsonb("colours").$type<Colour[]>().notNull().default([]),
    faqs: jsonb("faqs").$type<Faq[]>().notNull().default([]),
    ev: jsonb("ev").$type<EvInfo | null>(),

    heroImage: text("hero_image"),
    heroImageMobile: text("hero_image_mobile"),
    cardImage: text("card_image"),
    exteriorGallery: jsonb("exterior_gallery").$type<ImageRef[]>().notNull().default([]),
    interiorGallery: jsonb("interior_gallery").$type<ImageRef[]>().notNull().default([]),

    sourceUrl: text("source_url"),
    isPublished: boolean("is_published").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    isNewLaunch: boolean("is_new_launch").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(100),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("vehicles_category_idx").on(t.category)],
);

export const offers = pgTable("offers", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  description: text("description").notNull().default(""),
  offerType: text("offer_type", {
    enum: ["dealership", "exchange", "finance", "corporate", "festival", "limited"],
  })
    .notNull()
    .default("dealership"),
  vehicleSlugs: jsonb("vehicle_slugs").$type<string[]>().notNull().default([]),
  bannerImage: text("banner_image"),
  validFrom: date("valid_from").notNull(),
  validTo: date("valid_to").notNull(),
  terms: text("terms").notNull().default(""),
  ctaLabel: text("cta_label").notNull().default("Enquire Now"),
  isPublished: boolean("is_published").notNull().default(false),
  isVerified: boolean("is_verified").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(100),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const banners = pgTable("banners", {
  id: serial("id").primaryKey(),
  eyebrow: text("eyebrow").notNull().default(""),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  image: text("image"),
  mobileImage: text("mobile_image"),
  vehicleSlug: text("vehicle_slug"),
  ctaLabel: text("cta_label").notNull().default("Explore"),
  ctaHref: text("cta_href").notNull().default("/cars"),
  secondaryCtaLabel: text("secondary_cta_label"),
  secondaryCtaHref: text("secondary_cta_href"),
  theme: text("theme", { enum: ["dark", "ev", "artwork"] }).notNull().default("dark"),
  isActive: boolean("is_active").notNull().default(true),
  startsAt: date("starts_at"),
  endsAt: date("ends_at"),
  sortOrder: integer("sort_order").notNull().default(100),
});

export type OpeningHours = { days: string; hours: string };

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  type: text("type", { enum: ["showroom", "workshop", "showroom_workshop"] }).notNull(),
  description: text("description").notNull().default(""),
  addressLine: text("address_line").notNull().default(""),
  locality: text("locality").notNull().default(""),
  city: text("city").notNull().default("Bhubaneswar"),
  state: text("state").notNull().default("Odisha"),
  pincode: text("pincode").notNull().default(""),
  phone: text("phone").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  email: text("email").notNull().default(""),
  hours: jsonb("hours").$type<OpeningHours[]>().notNull().default([]),
  facilities: jsonb("facilities").$type<string[]>().notNull().default([]),
  latitude: text("latitude"),
  longitude: text("longitude"),
  mapsUrl: text("maps_url"),
  reviewUrl: text("review_url"), // the centre's Google review link ("Ask for reviews" in its Business Profile)
  areasServed: jsonb("areas_served").$type<string[]>().notNull().default([]),
  localInfo: text("local_info").notNull().default(""), // lightweight markdown: getting there, parking, nearby landmarks
  image: text("image"),
  isVerified: boolean("is_verified").notNull().default(false),
  isPublished: boolean("is_published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(100),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const LEAD_TYPES = [
  "test_drive",
  "vehicle_enquiry",
  "price_request",
  "callback",
  "service",
  "offer",
  "ev_enquiry",
  "contact",
  "finance",
  "exchange",
  "insurance",
  "accessories",
  "used_car",
] as const;
export type LeadType = (typeof LEAD_TYPES)[number];

/**
 * Every lead status. Sales and after-sales each use their own list and labels, as in the team's LMS sheets
 * (lib/leads/status.ts): "converted" reads Delivered for sales and Serviced for after-sales, "lost" reads Not interested.
 */
export const LEAD_STATUSES = [
  "new",
  "contacted",
  "follow_up",
  "not_reachable",
  "test_drive_scheduled",
  "test_drive_done",
  "booked",
  "converted",
  "complaint",
  "lost",
  "lost_to_competitor",
  "closed",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export type LeadEvent = {
  at: string;
  by: string;
  action: string;
  /** Status changes: the new status. Older entries have it only in `action` ("Status: new → booked"). */
  status?: LeadStatus;
  /** Outcomes reported to an ad platform; see lib/leads/conversions.ts. */
  conversion?: ConversionReport;
  /** A remark the team wrote after a call ("Remarks 1" in the old LMS sheet). Older remarks are actions starting "Note: ". */
  remark?: string;
};

/** The visitor's path to the enquiry, from the browser (lib/attribution.ts): every tagged or referred arrival, oldest first. */
export type LeadJourney = { visits: number; touches: Record<string, string>[] };

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadCode: text("lead_code").notNull().unique(),
    enquiryType: text("enquiry_type", { enum: LEAD_TYPES }).notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    vehicleSlug: text("vehicle_slug"),
    vehicleName: text("vehicle_name"),
    locationSlug: text("location_slug"),
    locationName: text("location_name"),
    preferredDate: date("preferred_date"),
    preferredTime: text("preferred_time"),
    registrationNumber: text("registration_number"),
    serviceType: text("service_type"),
    offerSlug: text("offer_slug"),
    message: text("message"),
    consent: boolean("consent").notNull().default(false),
    consentAt: timestamp("consent_at", { withTimezone: true }),
    consentWording: text("consent_wording"), // version of the checkbox text the visitor agreed to
    marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
    marketingOptInAt: timestamp("marketing_opt_in_at", { withTimezone: true }),

    sourcePage: text("source_page"),
    formId: text("form_id"),
    campaignName: text("campaign_name"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    utmTerm: text("utm_term"),
    utmContent: text("utm_content"),
    gclid: text("gclid"),
    fbclid: text("fbclid"),
    referrer: text("referrer"),
    landingPage: text("landing_page"),
    utmId: text("utm_id"), // ad campaign ID
    firstTouch: jsonb("first_touch").$type<Record<string, string>>(),
    lastTouch: jsonb("last_touch").$type<Record<string, string>>(), // every tag of the last touch, incl. ad set, ad, placement
    journey: jsonb("journey").$type<LeadJourney>(),
    channel: text("channel", { enum: LEAD_CHANNELS }), // from the last touch above; see lib/leads/channel.ts
    adPlatform: text("ad_platform", { enum: AD_PLATFORMS }), // Google Ads or Meta ads, from the last touch; see lib/leads/campaign.ts
    metaLeadId: text("meta_lead_id"), // Meta lead ad (instant form) lead ID; null for website enquiries. See lib/leads/meta-leads.ts

    status: text("status", { enum: LEAD_STATUSES }).notNull().default("new"),
    assignedTo: text("assigned_to"), // the lead's owner: a name from Admin → Settings → Lead owners
    notes: text("notes"),
    // Follow-up work, as in the team's LMS sheets. Every change is also written to history.
    followUpOn: date("follow_up_on"), // next follow-up call
    visitOn: date("visit_on"), // test drive date (sales) or service date (after-sales)
    variant: text("variant"), // variant / fuel the customer wants (sales)
    exchangeCar: boolean("exchange_car"), // has a car to exchange (sales); null = not asked
    lastRemark: text("last_remark"),
    lastRemarkAt: timestamp("last_remark_at", { withTimezone: true }), // when the team last logged a call or remark
    lastRemarkBy: text("last_remark_by"),
    history: jsonb("history").$type<LeadEvent[]>().notNull().default([]),
    notified: boolean("notified").notNull().default(false),

    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("leads_created_idx").on(t.createdAt),
    index("leads_status_idx").on(t.status),
    index("leads_type_idx").on(t.enquiryType),
    index("leads_ip_idx").on(t.ipHash, t.createdAt),
    index("leads_channel_idx").on(t.channel, t.createdAt),
    index("leads_ad_platform_idx").on(t.adPlatform, t.createdAt),
    index("leads_follow_up_idx").on(t.followUpOn),
    // One row per Meta lead: the webhook and the backup sync can both see the same lead.
    uniqueIndex("leads_meta_lead_idx").on(t.metaLeadId),
  ],
);

/** Meta lead IDs whose leads were deleted in the admin, so the Meta sync and webhook don't bring them back. */
export const deletedMetaLeads = pgTable("deleted_meta_leads", {
  metaLeadId: text("meta_lead_id").primaryKey(),
  leadCode: text("lead_code").notNull(),
  deletedBy: text("deleted_by").notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }).notNull().defaultNow(),
});

export const leadCounters = pgTable("lead_counters", {
  period: text("period").primaryKey(), // "S-2611" or "AS-2611" (lib/leads/code-format.ts); plain "2611" for the IDs before 13 Nov 2026
  value: integer("value").notNull().default(0),
});

/* ------------------------------------------------------------------ */
/* IVR calls (Omnisutra)                                               */
/* ------------------------------------------------------------------ */

/** The two Omnisutra IVR accounts: the sales line and the service line. */
export const IVR_LINES = ["sales", "service"] as const;
export type IvrLine = (typeof IVR_LINES)[number];
export const CALL_STATUSES = ["answered", "missed", "busy", "failed", "in_progress", "initiated"] as const;
export type CallStatus = (typeof CALL_STATUSES)[number];
export const CALL_SOURCES = ["report", "webhook", "click_to_call"] as const;
export type CallSource = (typeof CALL_SOURCES)[number];

/**
 * One row per IVR call, from Omnisutra's call report (the sync), its live webhook, or a click-to-call placed from a
 * lead. The sync and the webhook can both see a call: see lib/ivr/store.ts for how they are matched.
 */
export const ivrCalls = pgTable(
  "ivr_calls",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    line: text("line", { enum: IVR_LINES }).notNull(),
    direction: text("direction", { enum: ["inbound", "outbound"] }).notNull().default("inbound"),
    providerCallId: text("provider_call_id"), // Omnisutra's ID for the call, when it gives one
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    callerPhone: text("caller_phone").notNull(), // the customer: 10 digits for an Indian mobile, else as given
    ivrNumber: text("ivr_number"), // the IVR number that was called (Omnisutra's "channel")
    menuKey: text("menu_key"), // the key the caller pressed
    locationSlug: text("location_slug"),
    locationName: text("location_name"),
    agentPhone: text("agent_phone"), // the team member's phone the call was put through to
    status: text("status", { enum: CALL_STATUSES }).notNull(),
    providerStatus: text("provider_status"), // Omnisutra's own wording, e.g. "A-ANSWERED"
    durationSec: integer("duration_sec"),
    talkSec: integer("talk_sec"),
    recordingUrl: text("recording_url"),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
    source: text("source", { enum: CALL_SOURCES }).notNull(),
    placedBy: text("placed_by"), // the admin user who started a click-to-call
    raw: jsonb("raw"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("ivr_calls_provider_idx").on(t.line, t.providerCallId).where(sql`${t.providerCallId} is not null`),
    index("ivr_calls_started_idx").on(t.startedAt),
    index("ivr_calls_caller_idx").on(t.callerPhone, t.startedAt),
    index("ivr_calls_lead_idx").on(t.leadId, t.startedAt),
    index("ivr_calls_line_status_idx").on(t.line, t.status, t.startedAt),
  ],
);

/** Raw IVR webhook requests, kept 90 days so a payload the site doesn't recognise yet can be mapped. */
export const ivrEvents = pgTable(
  "ivr_events",
  {
    id: serial("id").primaryKey(),
    line: text("line", { enum: IVR_LINES }),
    result: text("result").notNull(), // "saved", "unrecognised" or an error
    callId: uuid("call_id"),
    payload: jsonb("payload"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ivr_events_received_idx").on(t.receivedAt)],
);

/** Last time each IVR line's call report was fetched, so admin page views don't sync more than every few minutes. */
export const ivrSyncState = pgTable("ivr_sync_state", {
  line: text("line", { enum: IVR_LINES }).primaryKey(),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }).notNull(),
  lastOkAt: timestamp("last_ok_at", { withTimezone: true }),
  lastError: text("last_error"),
});

/* ------------------------------------------------------------------ */
/* WhatsApp notifications                                              */
/* ------------------------------------------------------------------ */

export const NOTIFICATION_STATUSES = ["pending", "sending", "retry", "sent", "delivered", "read", "failed", "skipped"] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];
export const NOTIFICATION_AUDIENCES = ["customer", "sales", "service", "location"] as const;
export type NotificationAudience = (typeof NOTIFICATION_AUDIENCES)[number];

/** Outbox and delivery record: one row per WhatsApp message a lead triggers. */
export const leadNotifications = pgTable(
  "lead_notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    audience: text("audience", { enum: NOTIFICATION_AUDIENCES }).notNull(),
    recipient: text("recipient").notNull(), // 91XXXXXXXXXX
    template: text("template").notNull(),
    params: jsonb("params").$type<Record<string, string>>().notNull().default({}),
    buttonParam: text("button_param"), // dynamic part of a URL button, e.g. the lead's admin id
    ivrCallId: uuid("ivr_call_id").references(() => ivrCalls.id, { onDelete: "cascade" }), // the missed call a team alert is about
    status: text("status", { enum: NOTIFICATION_STATUSES }).notNull().default("pending"),
    skipReason: text("skip_reason"),
    providerMessageId: text("provider_message_id"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
    lastErrorCode: text("last_error_code"),
    lastError: text("last_error"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    readAt: timestamp("read_at", { withTimezone: true }),
    failedAt: timestamp("failed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // A lead's messages go out once each; a missed-call alert goes out once per call, so one lead can get several.
    uniqueIndex("lead_notifications_once_idx").on(t.leadId, t.audience, t.recipient, t.template).where(sql`${t.ivrCallId} is null`),
    uniqueIndex("lead_notifications_call_idx").on(t.ivrCallId, t.recipient).where(sql`${t.ivrCallId} is not null`),
    index("lead_notifications_message_idx").on(t.providerMessageId),
    index("lead_notifications_due_idx").on(t.status, t.nextAttemptAt),
    index("lead_notifications_recipient_idx").on(t.recipient, t.createdAt),
  ],
);

/** Raw WhatsApp webhook events and automatic replies, kept 90 days for auditing. */
export const whatsappEvents = pgTable(
  "whatsapp_events",
  {
    id: serial("id").primaryKey(),
    kind: text("kind", { enum: ["status", "inbound", "auto_reply"] }).notNull(),
    messageId: text("message_id"),
    phone: text("phone"), // 10 digits
    status: text("status"),
    payload: jsonb("payload"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("whatsapp_events_phone_idx").on(t.phone, t.receivedAt), index("whatsapp_events_received_idx").on(t.receivedAt)],
);

/** Mobiles that replied STOP (or were opted out in the admin). Checked before every automated message. */
export const contactOptOuts = pgTable("contact_opt_outs", {
  phone: text("phone").primaryKey(), // 10 digits
  scope: text("scope", { enum: ["promotional", "all"] }).notNull().default("all"),
  source: text("source").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  content: text("content").notNull().default(""), // lightweight markdown
  coverImage: text("cover_image"),
  category: text("category").notNull().default("News"),
  author: text("author").notNull().default("Volkswagen Bhubaneswar"),
  sourceUrl: text("source_url"),
  isPublished: boolean("is_published").notNull().default(false),
  publishedAt: date("published_at"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const testimonials = pgTable("testimonials", {
  id: serial("id").primaryKey(),
  customerName: text("customer_name").notNull(),
  locality: text("locality").notNull().default(""),
  vehicle: text("vehicle").notNull().default(""),
  quote: text("quote").notNull(),
  rating: integer("rating"),
  hasConsent: boolean("has_consent").notNull().default(false),
  isPublished: boolean("is_published").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(100),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const seoPages = pgTable(
  "seo_pages",
  {
    id: serial("id").primaryKey(),
    path: text("path").notNull(),
    title: text("title").notNull().default(""),
    description: text("description").notNull().default(""),
    ogImage: text("og_image"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("seo_pages_path_idx").on(t.path)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Vehicle = typeof vehicles.$inferSelect;
export type NewVehicle = typeof vehicles.$inferInsert;
export type Offer = typeof offers.$inferSelect;
export type Banner = typeof banners.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type LeadNotification = typeof leadNotifications.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Testimonial = typeof testimonials.$inferSelect;
export type User = typeof users.$inferSelect;
export type IvrCall = typeof ivrCalls.$inferSelect;
export type NewIvrCall = typeof ivrCalls.$inferInsert;
