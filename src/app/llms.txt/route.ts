import { getLocations, getPosts, getSiteSettings, getVehicles } from "@/lib/data/public";
import { formatDate, formatLakh } from "@/lib/format";
import { fullAddress, networkAreas, networkCounts } from "@/lib/maps";
import { siteUrl } from "@/lib/utils";

/**
 * /llms.txt (llmstxt.org): a plain summary of the dealership for AI assistants and answer engines, built from the same
 * data as the pages so it never drifts from them. Prices are listed only where an official source is recorded.
 */
export async function GET() {
  const [site, locations, vehicles, posts] = await Promise.all([getSiteSettings(), getLocations(), getVehicles(), getPosts(10)]);
  const centre = (l: (typeof locations)[number]) => {
    const parts = [fullAddress(l), l.phone && `Phone ${l.phone}`, l.hours.length && `Hours: ${l.hours.map((h) => `${h.days} ${h.hours}`).join("; ")}`];
    const areas = l.areasServed.length ? ` Serves ${l.areasServed.join(", ")}.` : "";
    return `- [${l.name}](${siteUrl(`/locations/${l.slug}`)}): ${parts.filter(Boolean).join(". ")}.${areas}`;
  };
  const car = (v: (typeof vehicles)[number]) => {
    const price = v.startingPrice && v.priceSourceUrl ? ` Ex-showroom from ${formatLakh(v.startingPrice)} (TATA Motors, checked ${formatDate(v.priceVerifiedAt)}).` : "";
    const range = v.ev?.range ? ` Range: ${v.ev.range}.` : "";
    return `- [${v.name}](${siteUrl(`/cars/${v.slug}`)}): ${v.bodyType}; ${v.fuelTypes.join(", ")}.${price}${range}`;
  };
  const showrooms = locations.filter((l) => l.type !== "workshop");
  const workshops = locations.filter((l) => l.type !== "showroom");
  const contact = [
    site.salesPhone && `Sales: ${site.salesPhone}`,
    site.servicePhone && `Service: ${site.servicePhone}`,
    site.whatsappNumber && `WhatsApp: +${site.whatsappNumber}`,
    site.salesEmail && `Email: ${site.salesEmail}`,
  ].filter(Boolean);

  const body = `# ${site.brandName}

> ${site.dealerName} is an authorised dealer of TATA Motors passenger vehicles with ${networkCounts(locations)} across ${networkAreas(locations)}, West Bengal, India. It sells new TATA cars and Tata.ev electric cars and offers test drives, car loan help, exchange of old cars, insurance, genuine accessories and servicing.

${contact.map((c) => `- ${c}`).join("\n")}
- Website: ${siteUrl("/")}

## Showrooms

${showrooms.map(centre).join("\n")}

## Service workshops

${workshops.map(centre).join("\n")}

## TATA cars sold

Prices are TATA Motors' published ex-showroom starting prices. On-road prices in West Bengal add registration, insurance and other charges and vary by variant; ask the dealership for a quote.

${vehicles.map(car).join("\n")}

## Book or enquire

- [Book a test drive](${siteUrl("/test-drive")}): choose a model, showroom and time; the team calls to confirm.
- [Car loan and EMI calculator](${siteUrl("/finance")}): estimate an EMI with your own rate and get help applying for a loan.
- [Exchange your car](${siteUrl("/exchange")}): get your current car evaluated towards a new TATA.
- [Book a service](${siteUrl("/service")}): periodic maintenance, repairs and genuine parts.
- [Car insurance and renewal](${siteUrl("/insurance")}) and [genuine accessories](${siteUrl("/accessories")}).
- [Current offers](${siteUrl("/offers")}): only verified, dated offers are listed.
- [Frequently asked questions](${siteUrl("/faq")}) and [all locations](${siteUrl("/locations")}).

## Good to know

- OSL Future never asks customers to pay a booking amount into a personal bank account or through an unofficial website.
- Specifications, features and prices follow TATA Motors' official pages (tata.cars and ev.tata.cars) on the date stated.
${posts.length ? `\n## Optional\n\n${posts.map((p) => `- [${p.title}](${siteUrl(`/news/${p.slug}`)}): ${p.excerpt}`).join("\n")}\n` : ""}`;

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
