import { BRAND } from "@/lib/brand";
import { getLiveOffers, getLocations, getPosts, getSiteSettings, getVehicles } from "@/lib/data/public";
import { formatDate, formatLakh } from "@/lib/format";
import { cityDistance, cityPath } from "@/lib/local";
import { fullAddress, networkAreas, networkCounts } from "@/lib/maps";
import { cities } from "@/lib/odisha-cities";
import { siteUrl } from "@/lib/utils";

const rupees = (n: number) => formatLakh(n).replace("₹", "Rs ");

/**
 * /llms.txt (llmstxt.org): a plain summary of the dealership for AI assistants and answer engines, built from the same
 * data as the pages so it never drifts from them. Prices are listed only where an official source is recorded, and
 * offers only when published, verified and in date.
 */
export async function GET() {
  const [site, locations, vehicles, posts, offers] = await Promise.all([getSiteSettings(), getLocations(), getVehicles(), getPosts(10), getLiveOffers()]);
  const centre = (l: (typeof locations)[number]) => {
    const parts = [
      fullAddress(l),
      l.phone && `Phone ${l.phone}`,
      l.hours.length && `Hours: ${l.hours.map((h) => `${h.days} ${h.hours}`).join("; ")}`,
      l.facilities.length && `Services: ${l.facilities.join(", ")}`,
    ];
    const areas = l.areasServed.length ? ` Serves ${l.areasServed.join(", ")}.` : "";
    return `- [${l.name}](${siteUrl(`/locations/${l.slug}`)}): ${parts.filter(Boolean).join(". ")}.${areas}`;
  };
  const car = (v: (typeof vehicles)[number]) => {
    const price =
      v.startingPrice && v.priceSourceUrl
        ? ` Ex-showroom from ${rupees(v.startingPrice)} (${BRAND.oemCountryName}${v.priceVerifiedAt ? `, checked ${formatDate(v.priceVerifiedAt)}` : ""}).`
        : " Price on request.";
    const extras = [v.isCbu && "Imported as a completely built unit, in limited numbers", v.seatingOptions.length > 1 && `Seating: ${v.seatingOptions.join(" or ")}`].filter(Boolean);
    return `- [${v.name}](${siteUrl(`/cars/${v.slug}`)}): ${v.bodyType}; ${[...v.fuelTypes, ...v.transmissions].join(", ")}.${price}${extras.length ? ` ${extras.join(". ")}.` : ""}`;
  };
  const showrooms = locations.filter((l) => l.type !== "workshop");
  const workshops = locations.filter((l) => l.type !== "showroom");
  const counts = networkCounts(locations, { workshop: "service centre", joiner: " and " });
  const areas = networkAreas(locations) || BRAND.city;
  const contact = [
    site.salesPhone && `Sales: ${site.salesPhone}`,
    site.servicePhone && `Service: ${site.servicePhone}`,
    site.whatsappNumber && `WhatsApp: +${site.whatsappNumber}`,
    site.salesEmail && `Email: ${site.salesEmail}`,
  ].filter(Boolean);

  const body = `# ${site.brandName}

> ${site.dealerName} is an authorised ${BRAND.oemCountryName} dealer${counts ? ` with ${counts}` : ""} in ${areas}, ${BRAND.state}, India. It sells new Volkswagen cars and Das WeltAuto certified pre-owned cars, and offers test drives, car loan help, exchange of old cars, insurance, genuine accessories and servicing. Buyers across ${BRAND.state} are served from ${BRAND.city}; the dealership has no branches in other towns.

${contact.map((c) => `- ${c}`).join("\n")}
- Website: ${siteUrl("/")}

## Sales showroom${showrooms.length === 1 ? "" : "s"}

${showrooms.map(centre).join("\n")}

## Service centre${workshops.length === 1 ? "" : "s"}

${workshops.map(centre).join("\n")}

## Volkswagen cars sold

Prices are ${BRAND.oemCountryName}'s published ex-showroom starting prices on the date stated. On-road prices in ${BRAND.state} add road tax, registration and insurance and vary by variant; see [Volkswagen on-road price in Bhubaneswar](${siteUrl("/on-road-price-bhubaneswar")}) or ask the dealership for a written quote.

${vehicles.map(car).join("\n")}

## Book or enquire

- [Book a test drive](${siteUrl("/test-drive")}): choose a model and a time; the team calls to confirm.
- [Car loan and EMI calculator](${siteUrl("/finance")}): estimate an EMI with your own rate and get help applying for a loan.
- [Exchange your car](${siteUrl("/exchange")}): get your current car evaluated towards a new Volkswagen.
- [Das WeltAuto pre-owned cars](${siteUrl("/used-cars")}): buy a certified pre-owned car or sell your car.
- [Book a service](${siteUrl("/service")}): servicing and repairs at the ${workshops.map((w) => w.locality || w.city).join(" and ") || BRAND.city} service centre.
- [Car insurance and renewal](${siteUrl("/insurance")}) and [genuine accessories](${siteUrl("/accessories")}).
- [Current offers](${siteUrl("/offers")}): only verified, dated offers are listed.${offers.length ? "" : " None is listed right now."}
- [Frequently asked questions](${siteUrl("/faq")}) and [both centres](${siteUrl("/locations")}).
${
  offers.length
    ? `\n## Current offers\n\n${offers.map((o) => `- [${o.title}](${siteUrl(`/offers/${o.slug}`)}): valid ${formatDate(o.validFrom)} to ${formatDate(o.validTo)}. Terms apply.`).join("\n")}\n`
    : ""
}
## Towns served across ${BRAND.state}

Buyers in these towns are served from the ${BRAND.city} showroom and service centre above; the dealership has no branch outside ${BRAND.city}. Distances are by road from ${BRAND.city}. [All towns](${siteUrl("/volkswagen-showroom")}).

${cities.map((c) => `- [Volkswagen in ${c.name}](${siteUrl(cityPath(c.slug))}): ${c.district} district, ${c.distanceKm === 0 ? "where the dealership is based" : cityDistance(c)}.`).join("\n")}

## Good to know

- Specifications, features and prices follow ${BRAND.oemCountryName}'s official pages (${BRAND.oemSite.replace(/^https?:\/\//, "").replace(/\/$/, "")}) on the date stated.
- Offers are shown only once the dealership has verified them, with validity dates and terms.
${posts.length ? `\n## Optional\n\n${posts.map((p) => `- [${p.title}](${siteUrl(`/news/${p.slug}`)}): ${p.excerpt}`).join("\n")}\n` : ""}`;

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
