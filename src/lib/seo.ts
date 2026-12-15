import "server-only";
import type { Metadata } from "next";
import type { Location, Post, Vehicle } from "@/db/schema";
import { BRAND } from "@/lib/brand";
import { getSeoOverride, getSiteSettings } from "@/lib/data/public";
import { openingHoursSpecification } from "@/lib/hours";
import { directionsUrl, networkAreas, networkCounts } from "@/lib/maps";
import type { SiteSettings } from "@/lib/settings-types";
import { siteUrl } from "@/lib/utils";

type MetaInput = {
  path: string;
  title: string;
  description: string;
  image?: string | null;
  type?: "website" | "article";
  noindex?: boolean;
};

/** Page metadata with admin-editable overrides (Admin → SEO), canonical URL and Open Graph. */
export async function buildMetadata(input: MetaInput): Promise<Metadata> {
  const [override, site] = await Promise.all([getSeoOverride(input.path), getSiteSettings()]);
  const title = override?.title || input.title;
  const description = override?.description || input.description;
  const image = override?.ogImage || input.image || "/og-default.png";
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: siteUrl(input.path) },
    robots: input.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: input.type ?? "website",
      url: siteUrl(input.path),
      siteName: site.brandName,
      title,
      description,
      locale: "en_IN",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

const absolute = (src: string) => (/^https?:/.test(src) ? src : siteUrl(src));

/** schema.org place for each area the dealership names in BRAND.areasServed: the state as a State, the rest as cities. */
export function areasServedJsonLd() {
  return BRAND.areasServed.map((name) =>
    name === BRAND.state ? { "@type": "State", name } : { "@type": "City", name, containedInPlace: { "@type": "State", name: BRAND.state } },
  );
}

const OEM = { "@type": "Brand", name: BRAND.oem } as const;

type DealerSite = Pick<SiteSettings, "brandName" | "dealerName" | "salesPhone" | "salesEmail" | "logoUrl" | "socials">;

/** Other names the dealership is known by, never repeating the main name. */
function otherNames(main: string, names: string[]) {
  return [...new Set(names.map((n) => n.trim()).filter((n) => n && n !== main))];
}

function postalAddress(l: Location) {
  return {
    "@type": "PostalAddress",
    streetAddress: l.addressLine || undefined,
    addressLocality: [l.locality, l.city].filter(Boolean).join(", "),
    addressRegion: l.state,
    postalCode: l.pincode || undefined,
    addressCountry: BRAND.country,
  };
}

/**
 * The dealership as one entity (@id /#dealer), with every centre as a department. Its address and phone are the main
 * sales showroom's, so the entity matches the dealer locator and Google Business Profile. Pages refer to it by @id.
 */
export function dealerJsonLd(site: DealerSite, locs: Location[]) {
  const sameAs = Object.values(site.socials).filter(Boolean);
  const showroom = locs.find((l) => l.type !== "workshop");
  const alternateName = otherNames(site.brandName, [site.dealerName, BRAND.legalName]);
  const counts = networkCounts(locs, { workshop: "service centre", joiner: " and " });
  const areas = networkAreas(locs);
  const telephone = site.salesPhone || showroom?.phone;
  return {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    "@id": siteUrl("/#dealer"),
    name: site.brandName,
    ...(alternateName.length ? { alternateName } : {}),
    description: `Authorised ${BRAND.oemCountryName} dealer${counts ? ` with ${counts}` : ""}${areas ? ` in ${areas}, ${BRAND.state}` : ""}, for new Volkswagen cars, test drives, finance, exchange, insurance, genuine accessories, Das WeltAuto pre-owned cars and servicing.`,
    url: siteUrl("/"),
    logo: absolute(site.logoUrl || "/icon-512.png"),
    image: siteUrl("/og-default.png"),
    brand: OEM,
    areaServed: areasServedJsonLd(),
    ...(showroom ? { address: postalAddress(showroom) } : {}),
    ...(telephone ? { telephone } : {}),
    ...(site.salesEmail ? { email: site.salesEmail } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    department: locs.map((l) => locationJsonLd(l)),
  };
}

/** WebSite entity for the homepage, so search engines and AI answers tie the site's names to the dealer. */
export function websiteJsonLd(site: Pick<SiteSettings, "brandName" | "dealerName">) {
  const alternateName = otherNames(site.brandName, [site.dealerName, BRAND.legalName]);
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": siteUrl("/#website"),
    name: site.brandName,
    ...(alternateName.length ? { alternateName } : {}),
    url: siteUrl("/"),
    inLanguage: "en-IN",
    publisher: { "@id": siteUrl("/#dealer") },
  };
}

const LOCATION_TYPES: Record<Location["type"], string | string[]> = {
  showroom: "AutoDealer",
  workshop: "AutoRepair",
  showroom_workshop: ["AutoDealer", "AutoRepair"],
};

/**
 * One centre: AutoDealer for a showroom, AutoRepair for a service centre. Its services come only from the centre's
 * facilities list (Admin → Locations), so the markup never claims a service the centre has not confirmed.
 */
export function locationJsonLd(l: Location) {
  const hours = openingHoursSpecification(l.hours);
  const id = siteUrl(`/locations/${l.slug}#place`);
  return {
    "@type": LOCATION_TYPES[l.type],
    "@id": id,
    name: l.name,
    ...(l.description ? { description: l.description } : {}),
    url: siteUrl(`/locations/${l.slug}`),
    ...(l.image ? { image: absolute(l.image) } : {}),
    brand: OEM,
    parentOrganization: { "@id": siteUrl("/#dealer") },
    ...(l.phone ? { telephone: l.phone } : {}),
    ...(l.email ? { email: l.email } : {}),
    address: postalAddress(l),
    ...(l.latitude && l.longitude
      ? { geo: { "@type": "GeoCoordinates", latitude: Number(l.latitude), longitude: Number(l.longitude) } }
      : {}),
    hasMap: directionsUrl(l),
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
    ...(l.areasServed.length ? { areaServed: l.areasServed.map((name) => ({ "@type": "Place", name })) } : {}),
    ...(l.facilities.length
      ? {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: `Services at ${l.name}`,
            itemListElement: l.facilities.map((name) => ({
              "@type": "Offer",
              itemOffered: { "@type": "Service", name, provider: { "@id": id } },
            })),
          },
        }
      : {}),
  };
}

/** A dealership service (finance, exchange, insurance...) offered across the network. */
export function serviceJsonLd(s: { name: string; path: string; description: string; serviceType: string; dateModified?: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: s.name,
    serviceType: s.serviceType,
    description: s.description,
    url: siteUrl(s.path),
    provider: { "@id": siteUrl("/#dealer") },
    brand: OEM,
    areaServed: areasServedJsonLd(),
    ...(s.dateModified ? { dateModified: s.dateModified } : {}),
  };
}

/** "5" → 5; "5 or 7", "5 / 7" → a range; anything unreadable is left out. */
function seatingCapacity(seating: string) {
  const seats = [...seating.matchAll(/\d+/g)].map((m) => Number(m[0])).filter((n) => n > 0 && n < 20);
  if (!seats.length) return undefined;
  const min = Math.min(...seats);
  const max = Math.max(...seats);
  return min === max ? min : { "@type": "QuantitativeValue", minValue: min, maxValue: max };
}

/**
 * A model page. `offers` is present only when the price is verified (a starting price with its official source URL),
 * and carries no availability or priceValidUntil, since neither is published by the manufacturer.
 */
export function vehicleJsonLd(v: Vehicle) {
  const verified = Boolean(v.startingPrice && v.priceSourceUrl);
  const image = v.heroImage || v.cardImage;
  const seats = seatingCapacity(v.seating);
  return {
    "@context": "https://schema.org",
    "@type": "Car",
    "@id": siteUrl(`/cars/${v.slug}#car`),
    name: v.name,
    brand: OEM,
    model: v.shortName,
    bodyType: v.bodyType,
    description: v.shortDescription,
    url: siteUrl(`/cars/${v.slug}`),
    ...(image ? { image: absolute(image) } : {}),
    ...(v.fuelTypes.length ? { fuelType: v.fuelTypes.join(", ") } : {}),
    ...(v.transmissions.length ? { vehicleTransmission: v.transmissions.join(", ") } : {}),
    ...(seats ? { seatingCapacity: seats } : {}),
    itemCondition: "https://schema.org/NewCondition",
    ...(verified
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "INR",
            price: v.startingPrice,
            description: `${v.priceLabel || "Starting from"}, ex-showroom (${BRAND.oemCountryName} published price)`,
            url: siteUrl(`/cars/${v.slug}`),
            itemCondition: "https://schema.org/NewCondition",
            seller: { "@id": siteUrl("/#dealer") },
          },
        }
      : {}),
  };
}

/** FAQPage: pass exactly the questions and answers shown on the page. */
export function faqJsonLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: siteUrl(it.path) })),
  };
}

/** A news post or guide. The dealership is the publisher; a named author is a Person, the dealership's name an Organization. */
export function articleJsonLd(p: Pick<Post, "slug" | "title" | "excerpt" | "coverImage" | "author" | "publishedAt" | "updatedAt">, brandName: string) {
  const author = p.author && p.author !== brandName ? { "@type": "Person", name: p.author } : { "@id": siteUrl("/#dealer") };
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": siteUrl(`/news/${p.slug}#article`),
    headline: p.title,
    ...(p.excerpt ? { description: p.excerpt } : {}),
    url: siteUrl(`/news/${p.slug}`),
    mainEntityOfPage: siteUrl(`/news/${p.slug}`),
    image: absolute(p.coverImage || "/og-default.png"),
    ...(p.publishedAt ? { datePublished: p.publishedAt } : {}),
    dateModified: (p.updatedAt instanceof Date ? p.updatedAt : new Date(p.updatedAt)).toISOString(),
    author,
    publisher: { "@id": siteUrl("/#dealer") },
    inLanguage: "en-IN",
  };
}

/**
 * The dealer entity as seen from a town page: the same @id as the homepage's AutoDealer, with the town as an area
 * served. It carries no address in the town, because the dealership has no branch there.
 */
export function dealerServesTownJsonLd(brandName: string, town: { name: string; district: string; path: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    "@id": siteUrl("/#dealer"),
    name: brandName,
    url: siteUrl("/"),
    brand: OEM,
    areaServed: {
      "@type": "City",
      name: town.name,
      containedInPlace: { "@type": "AdministrativeArea", name: `${town.district} district`, containedInPlace: { "@type": "State", name: BRAND.state } },
    },
    subjectOf: { "@type": "WebPage", url: siteUrl(town.path) },
  };
}
