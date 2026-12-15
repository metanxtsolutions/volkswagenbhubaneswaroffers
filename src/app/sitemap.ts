import type { MetadataRoute } from "next";
import { getLiveOffers, getLocations, getPosts, getVehicles } from "@/lib/data/public";
import { CATEGORY_LABELS } from "@/lib/format";
import { siteUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [vehicles, locations, posts, offers] = await Promise.all([getVehicles(), getLocations(), getPosts(), getLiveOffers()]);
  const staticPaths = ["/", "/cars", "/electric-vehicles", "/offers", "/test-drive", "/service", "/locations", "/about", "/contact", "/news", "/compare", "/finance", "/exchange", "/insurance", "/accessories", "/faq"];
  return [
    ...staticPaths.map((p) => ({ url: siteUrl(p), changeFrequency: "weekly" as const, priority: p === "/" ? 1 : 0.8 })),
    ...Object.keys(CATEGORY_LABELS).map((c) => ({ url: siteUrl(`/cars/category/${c}`), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...vehicles.map((v) => ({ url: siteUrl(`/cars/${v.slug}`), lastModified: v.updatedAt, changeFrequency: "weekly" as const, priority: 0.9 })),
    ...locations.map((l) => ({ url: siteUrl(`/locations/${l.slug}`), lastModified: l.updatedAt, changeFrequency: "monthly" as const, priority: 0.8 })),
    ...offers.map((o) => ({ url: siteUrl(`/offers/${o.slug}`), lastModified: o.updatedAt, changeFrequency: "daily" as const, priority: 0.7 })),
    ...posts.map((p) => ({ url: siteUrl(`/news/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...["/privacy-policy", "/terms"].map((p) => ({ url: siteUrl(p), changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
