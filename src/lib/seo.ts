import "server-only";
import type { Metadata } from "next";
import type { Location, Vehicle } from "@/db/schema";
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

type DealerSite = Pick<SiteSettings, "brandName" | "dealerName" | "salesPhone" | "salesEmail" | "logoUrl" | "socials">;

const AREAS_SERVED = ["Kolkata", "North 24 Parganas", "Hooghly", "West Bengal"];

/** The dealership as one entity, with every centre as a department. Pages refer to it by its @id. */
export function dealerJsonLd(site: DealerSite, locs: Location[]) {
  const sameAs = Object.values(site.socials).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    "@id": siteUrl("/#dealer"),
    name: site.brandName,
    alternateName: [...new Set([site.dealerName, "OSL Future TATA Motors"])],
    description: `Authorised TATA Motors passenger vehicle dealer with ${networkCounts(locs)} across ${networkAreas(locs)}, for new TATA cars, Tata.ev electric cars, test drives, finance, exchange and service.`,
    url: siteUrl("/"),
    logo: site.logoUrl || siteUrl("/icon.svg"),
    image: siteUrl("/og-default.png"),
    brand: { "@type": "Brand", name: "TATA Motors" },
    areaServed: AREAS_SERVED.map((name) => ({ "@type": "AdministrativeArea", name })),
    ...(site.salesPhone ? { telephone: site.salesPhone } : {}),
    ...(site.salesEmail ? { email: site.salesEmail } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    department: locs.map((l) => locationJsonLd(l)),
  };
}

/** WebSite entity for the homepage, so search engines and AI answers tie the site's names to the dealer. */
export function websiteJsonLd(site: Pick<SiteSettings, "brandName" | "dealerName">) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": siteUrl("/#website"),
    name: site.brandName,
    alternateName: [site.dealerName, "OSL Future"],
    url: siteUrl("/"),
    inLanguage: "en-IN",
    publisher: { "@id": siteUrl("/#dealer") },
  };
}

export function locationJsonLd(l: Location) {
  const type = l.type === "workshop" ? "AutoRepair" : "AutoDealer";
  const hours = openingHoursSpecification(l.hours);
  return {
    "@type": type,
    "@id": siteUrl(`/locations/${l.slug}#place`),
    name: `${l.name.replace(/^TATA /, "TATA Motors ")} | OSL Future`,
    url: siteUrl(`/locations/${l.slug}`),
    ...(l.image ? { image: l.image.startsWith("http") ? l.image : siteUrl(l.image) } : {}),
    brand: { "@type": "Brand", name: "TATA Motors" },
    parentOrganization: { "@id": siteUrl("/#dealer") },
    ...(l.phone ? { telephone: l.phone } : {}),
    ...(l.email ? { email: l.email } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: l.addressLine || undefined,
      addressLocality: [l.locality, l.city].filter(Boolean).join(", "),
      addressRegion: l.state,
      postalCode: l.pincode || undefined,
      addressCountry: "IN",
    },
    ...(l.latitude && l.longitude
      ? { geo: { "@type": "GeoCoordinates", latitude: Number(l.latitude), longitude: Number(l.longitude) } }
      : {}),
    hasMap: directionsUrl(l),
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
    ...(l.areasServed.length ? { areaServed: l.areasServed.map((name) => ({ "@type": "Place", name })) } : {}),
    ...(l.facilities.length ? { amenityFeature: l.facilities.map((name) => ({ "@type": "LocationFeatureSpecification", name, value: true })) } : {}),
  };
}

/** A dealership service (finance, exchange, insurance…) offered across the network. */
export function serviceJsonLd(s: { name: string; path: string; description: string; serviceType: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: s.name,
    serviceType: s.serviceType,
    description: s.description,
    url: siteUrl(s.path),
    provider: { "@id": siteUrl("/#dealer") },
    areaServed: AREAS_SERVED.map((name) => ({ "@type": "AdministrativeArea", name })),
  };
}

export function vehicleJsonLd(v: Vehicle) {
  const offer =
    v.startingPrice && v.priceSourceUrl
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: "INR",
            price: v.startingPrice,
            availability: "https://schema.org/InStock",
            seller: { "@id": siteUrl("/#dealer") },
          },
        }
      : {};
  return {
    "@context": "https://schema.org",
    "@type": "Car",
    name: v.name,
    brand: { "@type": "Brand", name: "TATA Motors" },
    model: v.shortName,
    bodyType: v.bodyType,
    description: v.shortDescription,
    url: siteUrl(`/cars/${v.slug}`),
    ...(v.heroImage ? { image: v.heroImage.startsWith("http") ? v.heroImage : siteUrl(v.heroImage) } : {}),
    fuelType: v.fuelTypes.join(", "),
    ...(v.seating ? { seatingCapacity: v.seating } : {}),
    ...offer,
  };
}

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
