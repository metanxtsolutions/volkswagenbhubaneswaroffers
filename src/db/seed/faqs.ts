import type { Faq } from "../schema";
import type { SeedVehicle } from "./types";

const lakh = (rupees: number) => `Rs ${(rupees / 100000).toFixed(2).replace(/\.00$/, "")} lakh`;

/** Dealership FAQs generated only from the vehicle's verified data (editable afterwards in the CMS). */
export function buildFaqs(v: SeedVehicle): Faq[] {
  const faqs: Faq[] = [];

  faqs.push({
    q: `What is the price of the ${v.name} in Bhubaneswar?`,
    a: v.startingPrice
      ? `Volkswagen India lists the ${v.name} at ${lakh(v.startingPrice)} ex-showroom${v.priceLabel && v.priceLabel !== "Starting from" ? ` (${v.priceLabel.replace(/\s*from$/i, "")} version)` : " as the starting price"}. The on-road price in Bhubaneswar also includes Odisha registration, insurance and other applicable charges, and depends on the variant. Request an on-road quote and Volkswagen Bhubaneswar will share the current breakdown in writing.`
      : `Volkswagen India has not published a starting price for the ${v.name} at the moment. Request a callback and our sales team will share the current ex-showroom and on-road prices for Bhubaneswar.`,
  });

  const powertrains = v.powertrains ?? [];
  if (v.isElectric && v.ev?.range) {
    faqs.push({
      q: `What is the range of the ${v.name}?`,
      a: `The ${v.name} has a certified range of ${v.ev.range}${v.ev.battery ? ` with the ${v.ev.battery} battery` : ""}.${v.ev.realWorldRange ? ` The manufacturer quotes a real-world range of ${v.ev.realWorldRange}.` : ""} Actual range depends on driving style, conditions and load.`,
    });
  } else if (powertrains.length) {
    const list = powertrains
      .map((p) => [p.name, p.fuel.toLowerCase(), p.power].filter(Boolean).join(" "))
      .join("; ");
    faqs.push({
      q: `Which engine and fuel options does the ${v.name} offer?`,
      a: `The ${v.name} is offered with: ${list}.${(v.transmissions ?? []).length ? ` Gearbox options include ${(v.transmissions ?? []).join(", ")}.` : ""}`,
    });
  }

  if (v.isElectric && v.ev?.charging?.length) {
    faqs.push({
      q: `How long does the ${v.name} take to charge?`,
      a: v.ev.charging.map((c) => `${c.method}: ${c.time}`).join(". ") + ". Times are as published by the manufacturer under test conditions.",
    });
  }

  if (v.safety?.rating || v.safety?.airbags) {
    faqs.push({
      q: `How safe is the ${v.name}?`,
      a: [
        v.safety.rating ? `The ${v.name} carries a ${v.safety.rating} rating.` : "",
        v.safety.airbags ? `It has ${v.safety.airbags} airbags.` : "",
        v.safety.adas ? `Driver assistance: ${v.safety.adas}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    });
  }

  if ((v.variants ?? []).length > 1) {
    faqs.push({
      q: `Which variants of the ${v.name} are available?`,
      a: `Volkswagen India offers the ${v.name} in these variants: ${(v.variants ?? []).map((x) => x.name).join(", ")}. Our team can help you compare features and prices across variants.`,
    });
  }

  faqs.push({
    q: `Can I take a test drive of the ${v.name} at Volkswagen Bhubaneswar?`,
    a: `Yes. Book a test drive online and choose a slot at our Pahal showroom, or at your home in Bhubaneswar and Cuttack. Our team will call you to confirm the slot and the availability of a demo vehicle.`,
  });

  faqs.push({
    q: `Can I exchange my current car or get finance for the ${v.name}?`,
    a: `Ask for an exchange evaluation of your current car and for finance options when you enquire. Our sales team will share the schemes that apply on the day of purchase.`,
  });

  return faqs;
}
