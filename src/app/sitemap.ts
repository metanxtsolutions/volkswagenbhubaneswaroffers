import type { MetadataRoute } from "next";
import { getLiveOffers, getLocations, getPosts, getVehicles } from "@/lib/data/public";
import { CATEGORY_LABELS } from "@/lib/format";
import { cityPath } from "@/lib/local";
import { cities, CITIES_UPDATED } from "@/lib/odisha-cities";
import { SERVICE_SUBPAGES } from "@/lib/service-pages";
import { siteUrl } from "@/lib/utils";

type Entry = MetadataRoute.Sitemap[number];

/** The latest of several dates, or undefined when none is known (better no lastModified than an invented one). */
function latest(...dates: (Date | string | null | undefined)[]) {
  const times = dates.filter(Boolean).map((d) => new Date(d as Date | string).getTime()).filter((t) => !Number.isNaN(t));
  return times.length ? new Date(Math.max(...times)) : undefined;
}

/**
 * Every indexable public page. lastModified comes from the database row behind the page (or, for the town pages, the
 * town copy and the centre details they show); pages without a recorded date carry none. Ad landing pages (/lp/*),
 * /admin, /api and confirmation pages are deliberately left out.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [vehicles, locations, posts, offers] = await Promise.all([getVehicles(), getLocations(), getPosts(), getLiveOffers()]);
  const catalogueUpdated = latest(...vehicles.map((v) => v.updatedAt));
  const centresUpdated = latest(...locations.map((l) => l.updatedAt));
  const page = (path: string, priority: number, changeFrequency: Entry["changeFrequency"], lastModified?: Date): Entry => ({
    url: siteUrl(path),
    ...(lastModified ? { lastModified } : {}),
    changeFrequency,
    priority,
  });

  return [
    page("/", 1, "weekly", latest(catalogueUpdated, ...offers.map((o) => o.updatedAt))),
    page("/cars", 0.9, "weekly", catalogueUpdated),
    ...Object.keys(CATEGORY_LABELS).map((c) =>
      page(`/cars/category/${c}`, 0.7, "weekly", latest(...vehicles.filter((v) => v.category === c).map((v) => v.updatedAt))),
    ),
    ...vehicles.map((v) => page(`/cars/${v.slug}`, 0.9, "weekly", v.updatedAt)),
    page("/compare", 0.6, "monthly", catalogueUpdated),
    page("/offers", 0.8, "daily", latest(...offers.map((o) => o.updatedAt))),
    ...offers.map((o) => page(`/offers/${o.slug}`, 0.7, "daily", o.updatedAt)),
    page("/test-drive", 0.8, "monthly"),
    page("/on-road-price-bhubaneswar", 0.8, "monthly", catalogueUpdated),
    page("/finance", 0.8, "monthly"),
    page("/exchange", 0.7, "monthly"),
    page("/insurance", 0.7, "monthly"),
    page("/accessories", 0.7, "monthly"),
    page("/used-cars", 0.7, "weekly"),
    page("/service", 0.8, "monthly", centresUpdated),
    ...SERVICE_SUBPAGES.map((s) => page(`/service/${s}`, 0.7, "monthly")),
    page("/photo-credits", 0.1, "yearly"),
    page("/locations", 0.8, "monthly", centresUpdated),
    ...locations.map((l) => page(`/locations/${l.slug}`, 0.8, "monthly", l.updatedAt)),
    page("/volkswagen-showroom", 0.8, "monthly", latest(CITIES_UPDATED, centresUpdated)),
    ...cities.map((c) => page(cityPath(c.slug), c.distanceKm <= 100 ? 0.7 : 0.6, "monthly", latest(CITIES_UPDATED, centresUpdated))),
    page("/about", 0.6, "monthly"),
    page("/contact", 0.6, "monthly", centresUpdated),
    page("/faq", 0.6, "monthly"),
    page("/news", 0.6, "weekly", latest(...posts.map((p) => p.updatedAt))),
    ...posts.map((p) => page(`/news/${p.slug}`, 0.5, "monthly", latest(p.updatedAt, p.publishedAt))),
    page("/privacy-policy", 0.2, "yearly"),
    page("/terms", 0.2, "yearly"),
  ];
}
