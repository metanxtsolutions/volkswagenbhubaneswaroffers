import type { Faq, Location } from "@/db/schema";
import { fullAddress } from "@/lib/maps";

/** The area in a centre's name: "TATA Showroom, Behala" → "Behala". */
export function areaName(l: Pick<Location, "name" | "locality" | "city">) {
  return l.name.split(",").slice(1).join(",").trim() || l.locality || l.city;
}

function list(items: string[]) {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? "");
}

/** Up to three other centres, closest first: same district, then the other kind (showroom ↔ workshop). */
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
  const hours = l.hours.length ? l.hours.map((h) => `${h.days}: ${h.hours}`).join("; ") : "";
  const call = phone ? ` Call ${phone}` : " Call us";
  const faqs: Faq[] = [
    {
      q: `Where is the TATA ${kind} in ${area}?`,
      a: `OSL Future's TATA Motors ${kind} is at ${fullAddress(l)}. Use Get Directions on this page to open the route in Google Maps.`,
    },
    {
      q: `What are the opening hours of the ${area} ${kind}?`,
      a: hours
        ? `${hours}. Timings can change on public holidays, so it is worth calling ahead.${call} before you visit.`
        : `${call.trim()} to confirm today's timings before you visit, or send an enquiry from this page and we will call you back.`,
    },
  ];
  if (workshop) {
    faqs.push({
      q: `How do I book a TATA car service at ${area}?`,
      a: `Use the form on this page or the service page: choose your model and this workshop, add your registration number and a preferred date, and a service advisor will call to confirm the appointment.${phone ? ` You can also call the service team on ${phone}.` : ""}`,
    });
    if (l.facilities.some((f) => /genuine/i.test(f))) {
      faqs.push({ q: `Does the ${area} workshop use genuine TATA parts?`, a: "Yes. The workshop uses genuine TATA parts, fitted to TATA Motors' specifications." });
    }
    faqs.push({
      q: "Can you check whether my TATA has a pending service campaign?",
      a: "Yes. Share your registration number when you book and our service advisor will check for any TATA Motors service campaigns that apply to your car.",
    });
  } else {
    faqs.push(
      {
        q: `Can I book a TATA test drive at the ${area} showroom?`,
        a: "Yes. Choose the model and this showroom on the test drive page or in the form on this page, and our team will call you to confirm a slot. We confirm which models and variants are available for a test drive when we call.",
      },
      {
        q: `Does the ${area} showroom help with car loans and exchange?`,
        a: "Yes. Our sales team can help you arrange a car loan and have your current car evaluated for exchange. You can estimate your EMI on our finance page and request an exchange valuation online before you visit.",
      },
    );
  }
  if (l.areasServed.length) {
    faqs.push({
      q: `Which areas does the ${area} ${kind} serve?`,
      a: `Customers come to this ${kind} from ${list(l.areasServed)}. You are welcome at any OSL Future ${workshop ? "workshop" : "showroom"}.`,
    });
  }
  return faqs;
}
