import type { Faq, Location } from "@/db/schema";
import { networkAreas, networkCounts } from "@/lib/maps";
import type { SiteSettings } from "@/lib/settings-types";

/*
 * Answers for the FAQ hub and the finance, exchange, insurance and service pages. They describe how OSL Future works
 * and general rules that apply to every buyer; they never state a price, rate or benefit the dealership has not published.
 */

export const FINANCE_FAQS: Faq[] = [
  {
    q: "How is a car loan EMI calculated?",
    a: "The EMI is P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the loan amount, r is the monthly interest rate (the yearly rate ÷ 12 ÷ 100) and n is the number of months. Our EMI calculator does this for you once you enter the rate you were quoted.",
  },
  {
    q: "What interest rate should I enter in the EMI calculator?",
    a: "Use the rate a bank or finance company has quoted you. Rates are set by each lender and depend on your income, credit history, the car and the tenure, so we do not show a default. Our team can tell you what lenders are currently offering for your chosen car.",
  },
  {
    q: "Is the loan based on the ex-showroom or the on-road price?",
    a: "Lenders usually finance a share of the on-road price, which adds registration, insurance and other charges to the ex-showroom price. Ask us for the on-road price of your variant and use it in the calculator for a closer estimate.",
  },
  {
    q: "How long can a car loan be?",
    a: "Lenders commonly offer tenures from one to seven years. A longer tenure lowers the EMI but increases the total interest you pay.",
  },
  {
    q: "Can I get a loan for a Tata.ev electric car?",
    a: "Yes. Electric cars are financed like other new cars, and some lenders run schemes for electric vehicles. Tell us the Tata.ev model you want and we will help you compare options.",
  },
  {
    q: "Can I use my old car's value towards the down payment?",
    a: "Yes. When you exchange your current car, its evaluated value is adjusted against the price of your new TATA, which reduces the amount you need to borrow.",
  },
];

export const EXCHANGE_FAQS: Faq[] = [
  {
    q: "Can I exchange a car that is not a TATA?",
    a: "Usually, yes. Tell us the make, model, year and kilometres driven and our team will confirm whether we can evaluate it and arrange a visit.",
  },
  {
    q: "What decides the exchange value of my car?",
    a: "Mainly its age, kilometres driven, condition, service history, number of previous owners, insurance claim history and current demand for that model. The final value is confirmed after the car is inspected.",
  },
  {
    q: "My car still has a loan on it. Can I exchange it?",
    a: "Yes. The outstanding loan is settled from the car's value. You will need a foreclosure letter from your lender, and after the loan is closed, the lender's NOC and Form 35 to remove the hypothecation from the registration certificate.",
  },
  {
    q: "Is there an exchange bonus on new TATA cars?",
    a: "Exchange bonuses run only at certain times and on certain models. When TATA Motors or OSL Future runs one, it is listed on our offers page with its dates and terms. Ask us about the bonus on the model you want.",
  },
];

export const INSURANCE_FAQS: Faq[] = [
  {
    q: "Is car insurance compulsory in India?",
    a: "Yes. Under the Motor Vehicles Act every car driven in a public place needs at least third-party insurance. A comprehensive policy adds cover for damage to your own car, theft, fire and natural calamities.",
  },
  {
    q: "What is a No Claim Bonus (NCB)?",
    a: "A discount on the own-damage premium for each claim-free year, which grows with consecutive claim-free years. It belongs to you rather than the car, so it can usually be carried to your next car when you sell or exchange the old one.",
  },
  {
    q: "What do I need to renew my car insurance?",
    a: "Your registration number or RC and your current or previous policy. If the policy has already expired, the insurer may ask for an inspection of the car before renewing.",
  },
  {
    q: "Which add-ons are worth considering?",
    a: "Common add-ons include zero depreciation, engine protection, return to invoice, consumables cover and roadside assistance. Which ones suit you depends on the car's age, where you drive and your budget; our team can explain the options in a quote.",
  },
  {
    q: "What should I do after an accident?",
    a: "Make sure everyone is safe, take photos, inform your insurer to register the claim and, for third-party injury or damage, the police. Then tow the car to a repairer of your choice, and call the OSL Future service team for advice on the next step.",
  },
];

export function serviceFaqs(site: Pick<SiteSettings, "servicePhone">, workshops: Location[]): Faq[] {
  const names = workshops.map((w) => w.name.replace(/^TATA Workshop, /, ""));
  return [
    {
      q: "Where can I get my TATA car serviced?",
      a: `At any of OSL Future's ${workshops.length} TATA workshops${names.length ? `: ${names.join(", ")}` : ""}. Each workshop's page has its address, directions and a booking form.`,
    },
    {
      q: "How do I book a TATA car service?",
      a: `Book online on the service page or a workshop's page: choose your model and workshop, add your registration number and a preferred date, and a service advisor will call to confirm.${site.servicePhone ? ` You can also call the service team on ${site.servicePhone}.` : ""}`,
    },
    {
      q: "Do you use genuine TATA parts?",
      a: "Yes. Our workshops use genuine TATA parts and accessories, fitted to TATA Motors' specifications.",
    },
    {
      q: "Can you check whether my car has a pending service campaign?",
      a: "Yes. Share your registration number when you book and we will check for any TATA Motors service campaigns that apply to your car.",
    },
  ];
}

/** Questions about OSL Future itself, built from the current settings and centres. */
export function dealerFaqs(site: SiteSettings, locations: Location[], models: string[]): Faq[] {
  const showrooms = locations.filter((l) => l.type !== "workshop").map((l) => l.name.replace(/^TATA Showroom, /, ""));
  const contact = [site.salesPhone && `sales on ${site.salesPhone}`, site.servicePhone && `service on ${site.servicePhone}`].filter(Boolean).join(" and ");
  return [
    {
      q: "Is OSL Future an authorised TATA Motors dealer?",
      a: `Yes. ${site.brandName} is an authorised dealer of TATA Motors passenger vehicles, with ${networkCounts(locations)} across ${networkAreas(locations)}.`,
    },
    {
      q: "Where are OSL Future's TATA showrooms?",
      a: `OSL Future has TATA showrooms in ${showrooms.join(", ")}. The locations page lists every showroom and workshop with its address, phone number and directions.`,
    },
    {
      q: "Which TATA cars can I buy at OSL Future?",
      a: `The current TATA passenger range, including ${models.join(", ")}. Each model's page shows its engines or battery options, features, safety rating and the official ex-showroom starting price.`,
    },
    {
      q: "Are the prices on this website on-road prices?",
      a: "No. The prices shown are ex-showroom starting prices as published by TATA Motors on tata.cars and ev.tata.cars, with the date they were checked. The on-road price adds registration, insurance and other charges and depends on the variant, so ask us for the on-road price of the version you want.",
    },
    {
      q: "How do I pay a booking amount safely?",
      a: "Pay only at an OSL Future showroom or through an official channel our team confirms in writing. OSL Future will never ask you to pay into a personal bank account or through an unofficial website.",
    },
    {
      q: "How do I book a test drive?",
      a: "Choose a model, a showroom and a preferred time on the test drive page, or use the form on any model page. Our team will call to confirm the slot and the model's availability.",
    },
    {
      q: "How can I contact OSL Future?",
      a: `Call ${contact || "us"}, message us on WhatsApp${site.salesEmail ? `, or email ${site.salesEmail}` : ""}. You can also leave your number on any page and we will call you back.`,
    },
  ];
}

export const EV_FAQS: Faq[] = [
  {
    q: "What is the Tata.ev lifetime battery warranty?",
    a: "Tata.ev offers a lifetime high-voltage battery warranty on models including the Nexon.ev 45, Curvv.ev, Harrier.ev, Sierra.ev and Punch.ev 40 kWh. According to Tata.ev's terms, lifetime means 15 years from first registration for privately registered cars, and different terms apply to later owners and commercial use.",
  },
  {
    q: "Where can I see each Tata.ev's range and charging time?",
    a: "Each Tata.ev model page lists its battery options, certified range and charging times as published by Tata.ev, and the electric vehicles page compares the range side by side.",
  },
  {
    q: "Can I test drive a Tata.ev?",
    a: "Yes. Choose the Tata.ev model on the test drive page and our team will confirm which showroom has it available and call you with a slot.",
  },
];
