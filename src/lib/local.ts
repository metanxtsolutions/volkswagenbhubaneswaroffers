import type { Faq, Location } from "@/db/schema";
import { BRAND } from "@/lib/brand";
import { fullAddress } from "@/lib/maps";
import type { City } from "@/lib/odisha-cities";

/** The area in a centre's name: "Volkswagen Showroom, Pahal" → "Pahal". */
export function areaName(l: Pick<Location, "name" | "locality" | "city">) {
  return l.name.split(",").slice(1).join(",").trim() || l.locality || l.city;
}

function list(items: string[]) {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? "");
}

const hoursText = (l: Pick<Location, "hours">) => l.hours.map((h) => `${h.days}: ${h.hours}`).join("; ");

/** Up to three other centres, closest first: same city, then the other kind (showroom ↔ service centre). */
export function nearbyLocations(l: Location, all: Location[], max = 3) {
  const score = (o: Location) => (o.city === l.city ? 2 : 0) + ((o.type === "workshop") !== (l.type === "workshop") ? 1 : 0);
  return all
    .filter((o) => o.slug !== l.slug)
    .map((o, i) => ({ o, s: score(o), i }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, max)
    .map((x) => x.o);
}

/** Questions people ask about a dealership near them, answered only from the centre's own details. */
export function locationFaqs(l: Location, phone: string): Faq[] {
  const area = areaName(l);
  const workshop = l.type === "workshop";
  const kind = workshop ? "service centre" : "showroom";
  const hours = hoursText(l);
  const call = phone ? `Call ${phone}` : "Call us";
  const has = (re: RegExp) => l.facilities.some((f) => re.test(f));
  const faqs: Faq[] = [
    {
      q: `Where is the Volkswagen ${kind} in ${area}?`,
      a: `${BRAND.name}'s ${kind} is at ${fullAddress(l)}. Use Get Directions on this page to open the route in Google Maps.`,
    },
    {
      q: `What are the opening hours of the ${area} ${kind}?`,
      a: hours
        ? `${hours}. Timings can change on public holidays, so it is worth calling ahead. ${call} before you visit.`
        : `${call} to confirm today's timings before you visit, or send an enquiry from this page and we will call you back.`,
    },
  ];
  if (workshop) {
    if (l.facilities.length) {
      faqs.push({
        q: `What services does the ${area} service centre offer?`,
        a: `${list(l.facilities)}. Ask the service team about any other work before you bring the car in.`,
      });
    }
    faqs.push({
      q: `How do I book a Volkswagen service at ${area}?`,
      a: `Use the form on this page or the service page: choose your model and this service centre, add your registration number and a preferred date, and a service advisor will call to confirm the appointment.${phone ? ` You can also call the service team on ${phone}.` : ""}`,
    });
    if (has(/genuine/i)) {
      faqs.push({ q: `Does the ${area} service centre use genuine Volkswagen parts?`, a: "Yes. The service centre fits genuine Volkswagen parts." });
    }
  } else {
    if (has(/test drive/i)) {
      faqs.push({
        q: `Can I book a Volkswagen test drive at the ${area} showroom?`,
        a: "Yes. Choose the model and this showroom on the test drive page or in the form on this page, and our team will call you to confirm a slot. We confirm which models and variants are available for a test drive when we call.",
      });
    }
    if (has(/finance|loan|exchange/i)) {
      faqs.push({
        q: `Does the ${area} showroom help with car loans and exchange?`,
        a: "Yes. Our sales team can help you arrange a car loan and have your current car evaluated for exchange. You can estimate your EMI on our finance page and request an exchange valuation online before you visit.",
      });
    }
  }
  if (l.areasServed.length) {
    faqs.push({
      q: `Which areas does the ${area} ${kind} serve?`,
      a: `Customers come to this ${kind} from ${list(l.areasServed)}.`,
    });
  }
  return faqs;
}

/* ---------- Odisha town pages (/volkswagen-showroom/[city]) ---------- */

export const cityPath = (slug: string) => `/volkswagen-showroom/${slug}`;

/** The dealership's two centres as seen from a town page: the sales showroom and the service centre. */
export type Network = { showroom?: Location; workshop?: Location; salesPhone: string; servicePhone: string };

export function networkFor(locations: Location[], phones: { salesPhone: string; servicePhone: string }): Network {
  return {
    showroom: locations.find((l) => l.type !== "workshop"),
    workshop: locations.find((l) => l.type !== "showroom"),
    salesPhone: phones.salesPhone,
    servicePhone: phones.servicePhone,
  };
}

const isHome = (c: Pick<City, "distanceKm">) => c.distanceKm === 0;

/** "about 28 km from Bhubaneswar, about 45 minutes by road" */
export function cityDistance(c: Pick<City, "distanceKm" | "driveTime" | "name">) {
  return isHome(c) ? `in ${c.name}` : `about ${c.distanceKm} km from ${BRAND.city}, ${c.driveTime} by road`;
}

/**
 * The answer-first opening paragraph (40 to 60 words): who serves the town, from where, how far, and what we do.
 * It never implies a branch in the town: everything is "from" the Bhubaneswar centres.
 */
export function cityIntro(c: City, net: Network) {
  const showroomAt = net.showroom ? `${areaName(net.showroom)}, ${net.showroom.city}` : BRAND.city;
  const workshopAt = net.workshop ? areaName(net.workshop) : BRAND.city;
  if (isHome(c)) {
    return `${BRAND.name} is the authorised ${BRAND.oemCountryName} dealer in ${c.name}. You can see the full Volkswagen range at our sales showroom at ${showroomAt}, and have your car serviced at our ${workshopAt} service centre. Test drives, finance, exchange, insurance, delivery and servicing are all handled by one team in the city.`;
  }
  return `Volkswagen buyers in ${c.name} are served by ${BRAND.name}, the authorised ${BRAND.oemCountryName} dealer, from our sales showroom at ${showroomAt}. ${c.name} is ${cityDistance(c)}. We arrange test drives, finance, exchange, insurance and delivery for ${c.name} buyers, and service cars at our ${workshopAt} service centre.`;
}

/** Local questions for a town page. Pair with faqJsonLd(faqs) so the markup matches the visible answers. */
export function cityFaqs(c: City, net: Network): Faq[] {
  const { showroom, workshop } = net;
  const showroomAddress = showroom ? fullAddress(showroom) : `${BRAND.city}, ${BRAND.state}`;
  const salesCall = net.salesPhone ? ` Call ${net.salesPhone} to speak to our sales team.` : "";
  const faqs: Faq[] = [];

  faqs.push(
    isHome(c)
      ? {
          q: `Where is the Volkswagen showroom in ${c.name}?`,
          a: `${BRAND.name}'s sales showroom is at ${showroomAddress}.${salesCall}`,
        }
      : {
          q: `Where is the nearest ${BRAND.name} showroom to ${c.name}?`,
          a: `Our sales showroom is at ${showroomAddress}. ${BRAND.name} does not have a showroom in ${c.name}: buyers from ${c.name} are served from Bhubaneswar, which is ${cityDistance(c)}.${salesCall}`,
        },
  );

  faqs.push({
    q: `What is the Volkswagen on-road price in ${c.name}?`,
    a: isHome(c)
      ? "The on-road price is the ex-showroom price plus Odisha road tax, registration and insurance, with accessories optional. It depends on the variant and the insurance cover you choose, so ask us for a written line-by-line breakup for your variant."
      : `The on-road price is the ex-showroom price plus Odisha road tax, registration and insurance, with accessories optional. Road tax follows one structure across Odisha, so the on-road price for ${c.name} is broadly the same as in Bhubaneswar. Ask us for a written breakup for your variant.`,
  });

  faqs.push({
    q: isHome(c) ? `Can I book a Volkswagen test drive in ${c.name}?` : `Can I take a Volkswagen test drive from ${c.name}?`,
    a: isHome(c)
      ? `Yes. Book a slot at our ${showroom ? areaName(showroom) : BRAND.city} showroom or ask for a test drive at your home or office, and our team will call to confirm which models and variants are available.`
      : `Yes. Test drives are at our ${showroom ? areaName(showroom) : BRAND.city} showroom. If you would like one nearer ${c.name}, share your address and preferred time and we will tell you what we can arrange, planning ahead so the model you want is available.`,
  });

  faqs.push({
    q: `Do Volkswagen offers apply to buyers from ${c.name}?`,
    a: `Yes. Any offer we publish applies to buyers from ${c.name} on the same terms as in Bhubaneswar. We list an offer only once it is verified, with its validity dates and terms, and schemes change, so we confirm the current one in writing before you book.`,
  });

  if (workshop) {
    const hours = hoursText(workshop);
    faqs.push({
      q: `Where can I get my Volkswagen serviced from ${c.name}?`,
      a: `At our authorised service centre at ${fullAddress(workshop)}${hours ? ` (${hours})` : ""}.${net.servicePhone || workshop.phone ? ` Call ${workshop.phone || net.servicePhone} to book a slot.` : " Book a slot from our service page."}`,
    });
  }

  if (!isHome(c)) {
    faqs.push({
      q: `Can my new Volkswagen be registered in ${c.district} district?`,
      a: `Yes. We can complete the registration under the RTO for ${c.district} district. Share your address proof and we will confirm the process and the timeline for ${c.name}.`,
    });
  }
  return faqs;
}

const RADIANS = Math.PI / 180;

/** Straight-line distance between two towns, only used to order "nearby towns" links (never shown). */
function kmBetween(a: Pick<City, "lat" | "lng">, b: Pick<City, "lat" | "lng">) {
  const dLat = (b.lat - a.lat) * RADIANS;
  const dLng = (b.lng - a.lng) * RADIANS;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RADIANS) * Math.cos(b.lat * RADIANS) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** The towns geographically closest to this one, for the "nearby towns" links. */
export function nearbyCities(c: City, all: City[], max = 6) {
  return all
    .filter((o) => o.slug !== c.slug)
    .map((o) => ({ o, d: kmBetween(c, o) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map((x) => x.o);
}

/** Words in a string, for the 40 to 60 word intro rule. */
export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
