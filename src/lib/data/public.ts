import "server-only";
import { and, asc, desc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { banners, locations, offers, posts, seoPages, settings, testimonials, vehicles } from "@/db/schema";
import type { Vehicle } from "@/db/schema";
import {
  DEFAULT_ABOUT,
  DEFAULT_HOMEPAGE,
  DEFAULT_IVR,
  DEFAULT_LEAD_TEAM,
  DEFAULT_SITE,
  DEFAULT_TRACKING,
  DEFAULT_WHATSAPP,
  type AboutSettings,
  type HomepageSettings,
  type IvrSettings,
  type LeadTeamSettings,
  type SiteSettings,
  type TrackingSettings,
  type WhatsAppSettings,
} from "@/lib/settings-types";
import { todayIST } from "@/lib/utils";

/*
 * Every public read goes through a cached function so pages are prerendered into the
 * static shell. Admin mutations call updateTag(<tag>) to publish edits immediately.
 */

export type VehicleSummary = Pick<
  Vehicle,
  | "slug"
  | "name"
  | "shortName"
  | "tagline"
  | "shortDescription"
  | "category"
  | "bodyType"
  | "silhouette"
  | "accentColor"
  | "fuelTypes"
  | "transmissions"
  | "isElectric"
  | "startingPrice"
  | "priceLabel"
  | "priceSourceUrl"
  | "highlights"
  | "cardImage"
  | "heroImage"
  | "isFeatured"
  | "isNewLaunch"
  | "seating"
> & { range: string | null };

export function toSummary(v: Vehicle): VehicleSummary {
  return {
    slug: v.slug,
    name: v.name,
    shortName: v.shortName,
    tagline: v.tagline,
    shortDescription: v.shortDescription,
    category: v.category,
    bodyType: v.bodyType,
    silhouette: v.silhouette,
    accentColor: v.accentColor,
    fuelTypes: v.fuelTypes,
    transmissions: v.transmissions,
    isElectric: v.isElectric,
    // A price is only exposed when its official source is recorded.
    startingPrice: v.priceSourceUrl ? v.startingPrice : null,
    priceLabel: v.priceLabel,
    priceSourceUrl: v.priceSourceUrl,
    highlights: v.highlights,
    cardImage: v.cardImage,
    heroImage: v.heroImage,
    isFeatured: v.isFeatured,
    isNewLaunch: v.isNewLaunch,
    seating: v.seating,
    range: v.ev?.range ?? null,
  };
}

export async function getVehicles(): Promise<Vehicle[]> {
  "use cache";
  cacheLife("content");
  cacheTag("vehicles");
  return db.select().from(vehicles).where(eq(vehicles.isPublished, true)).orderBy(asc(vehicles.sortOrder), asc(vehicles.name));
}

export async function getVehicleSummaries(): Promise<VehicleSummary[]> {
  "use cache";
  cacheLife("content");
  cacheTag("vehicles");
  const rows = await getVehicles();
  return rows.map(toSummary);
}

export async function getVehicle(slug: string): Promise<Vehicle | null> {
  "use cache";
  cacheLife("content");
  cacheTag("vehicles", `vehicle:${slug}`);
  const [row] = await db
    .select()
    .from(vehicles)
    .where(and(eq(vehicles.slug, slug), eq(vehicles.isPublished, true)))
    .limit(1);
  if (!row) return null;
  if (!row.priceSourceUrl) row.startingPrice = null;
  return row;
}

/** Minimal option lists used by enquiry forms. */
export async function getFormOptions() {
  "use cache";
  cacheLife("content");
  cacheTag("vehicles", "locations");
  const [v, l] = await Promise.all([getVehicles(), getLocations()]);
  return {
    vehicles: v.map((x) => ({ slug: x.slug, name: x.name, isElectric: x.isElectric })),
    locations: l.map((x) => ({ slug: x.slug, name: x.name, type: x.type })),
  };
}

async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const [row] = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  if (!row) return fallback;
  return { ...fallback, ...(row.value as object) } as T;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("content");
  cacheTag("settings");
  return getSetting("site", DEFAULT_SITE);
}

export async function getTrackingSettings(): Promise<TrackingSettings> {
  "use cache";
  cacheLife("content");
  cacheTag("settings");
  const value = await getSetting("tracking", DEFAULT_TRACKING);
  // Outcomes added in code after the settings were last saved keep their default names.
  return { ...value, outcomeConversions: { ...DEFAULT_TRACKING.outcomeConversions, ...value.outcomeConversions } };
}

export async function getWhatsAppSettings(): Promise<WhatsAppSettings> {
  "use cache";
  cacheLife("content");
  cacheTag("settings");
  return getSetting("whatsapp", DEFAULT_WHATSAPP);
}

/** The CR teams who own leads (Admin → Settings → Lead owners). */
export async function getLeadTeam(): Promise<LeadTeamSettings> {
  "use cache";
  cacheLife("content");
  cacheTag("settings");
  return getSetting("leadTeam", DEFAULT_LEAD_TEAM);
}

export async function getIvrSettings(): Promise<IvrSettings> {
  "use cache";
  cacheLife("content");
  cacheTag("settings");
  const value = await getSetting("ivr", DEFAULT_IVR);
  return { ...value, sales: { ...DEFAULT_IVR.sales, ...value.sales }, service: { ...DEFAULT_IVR.service, ...value.service } };
}

/** Tracking IDs the site loads: Admin → Settings first, then environment variables for any ID left empty there. */
export async function getActiveTracking(): Promise<TrackingSettings> {
  const saved = await getTrackingSettings();
  const env = process.env;
  const defaultLabel = saved.googleAdsLabels.default || env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL || "";
  return {
    gtmId: saved.gtmId || env.NEXT_PUBLIC_GTM_ID || "",
    ga4Id: saved.ga4Id || env.NEXT_PUBLIC_GA4_ID || "",
    metaPixelId: saved.metaPixelId || env.NEXT_PUBLIC_META_PIXEL_ID || "",
    googleAdsId: saved.googleAdsId || env.NEXT_PUBLIC_GOOGLE_ADS_ID || "",
    googleAdsLabels: { ...saved.googleAdsLabels, ...(defaultLabel ? { default: defaultLabel } : {}) },
    outcomeConversions: saved.outcomeConversions,
  };
}

export async function getHomepageSettings(): Promise<HomepageSettings> {
  "use cache";
  cacheLife("content");
  cacheTag("settings");
  const value = await getSetting("homepage", DEFAULT_HOMEPAGE);
  // Keep any sections added in code after the settings row was first written.
  const known = new Set(value.sections.map((s) => s.key));
  const missing = DEFAULT_HOMEPAGE.sections.filter((s) => !known.has(s.key));
  return { ...value, sections: [...value.sections, ...missing] };
}

export async function getAboutSettings(): Promise<AboutSettings> {
  "use cache";
  cacheLife("content");
  cacheTag("settings");
  return getSetting("about", DEFAULT_ABOUT);
}

export async function getActiveBanners() {
  "use cache";
  cacheLife("offers");
  cacheTag("banners");
  const today = todayIST();
  return db
    .select()
    .from(banners)
    .where(
      and(
        eq(banners.isActive, true),
        or(isNull(banners.startsAt), lte(banners.startsAt, today)),
        or(isNull(banners.endsAt), gte(banners.endsAt, today)),
      ),
    )
    .orderBy(asc(banners.sortOrder));
}

/** Only published, verified offers that are valid today. */
export async function getLiveOffers() {
  "use cache";
  cacheLife("offers");
  cacheTag("offers");
  const today = todayIST();
  return db
    .select()
    .from(offers)
    .where(
      and(
        eq(offers.isPublished, true),
        eq(offers.isVerified, true),
        lte(offers.validFrom, today),
        gte(offers.validTo, today),
      ),
    )
    .orderBy(asc(offers.sortOrder), asc(offers.validTo));
}

export async function getLiveOffer(slug: string) {
  "use cache";
  cacheLife("offers");
  cacheTag("offers");
  const live = await getLiveOffers();
  return live.find((o) => o.slug === slug) ?? null;
}

export async function getLocations() {
  "use cache";
  cacheLife("content");
  cacheTag("locations");
  return db.select().from(locations).where(eq(locations.isPublished, true)).orderBy(asc(locations.sortOrder));
}

export async function getLocation(slug: string) {
  "use cache";
  cacheLife("content");
  cacheTag("locations");
  const all = await getLocations();
  return all.find((l) => l.slug === slug) ?? null;
}

export async function getPosts(limit?: number) {
  "use cache";
  cacheLife("content");
  cacheTag("posts");
  const today = todayIST();
  const q = db
    .select()
    .from(posts)
    .where(and(eq(posts.isPublished, true), lte(posts.publishedAt, today)))
    .orderBy(desc(posts.publishedAt), desc(posts.id));
  return limit ? q.limit(limit) : q;
}

export async function getPost(slug: string) {
  "use cache";
  cacheLife("content");
  cacheTag("posts");
  const all = await getPosts();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getTestimonials() {
  "use cache";
  cacheLife("content");
  cacheTag("testimonials");
  return db
    .select()
    .from(testimonials)
    .where(and(eq(testimonials.isPublished, true), eq(testimonials.hasConsent, true)))
    .orderBy(asc(testimonials.sortOrder));
}

export async function getSeoOverride(path: string) {
  "use cache";
  cacheLife("content");
  cacheTag("seo");
  const [row] = await db.select().from(seoPages).where(eq(seoPages.path, path)).limit(1);
  return row ?? null;
}
