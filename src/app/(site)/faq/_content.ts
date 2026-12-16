import type { Faq, Location } from "@/db/schema";
import { networkCounts } from "@/lib/maps";
import type { SiteSettings } from "@/lib/settings-types";

/*
 * Answers for the FAQ hub and the exchange, insurance, service and Das WeltAuto pages. They describe how Volkswagen
 * Bhubaneswar works and the published Volkswagen India ownership package; they never state a price, rate or benefit
 * the dealership has not published. Every page renders these exact strings, so the FAQPage markup matches the text.
 */

/** The standard package on a new Volkswagen in India, as published by Volkswagen India. */
export const VW_PACKAGE = {
  warranty: "4 years or 1,00,000 km, whichever comes first",
  freeServices: 3,
  roadside: "4 years, 24x7 across India",
} as const;

export const FINANCE_FAQS: Faq[] = [
  {
    q: "How is a car loan EMI calculated?",
    a: "The EMI is P × r × (1 + r)^n ÷ ((1 + r)^n - 1), where P is the loan amount, r is the monthly interest rate (the yearly rate ÷ 12 ÷ 100) and n is the number of months. Our EMI calculator does this for you once you enter the rate you were quoted.",
  },
  {
    q: "What interest rate should I enter in the EMI calculator?",
    a: "Use the rate a bank or finance company has quoted you. Rates are set by each lender and depend on your income, credit history, the car and the tenure, so we do not show a default. Our team can tell you what lenders are currently offering for your chosen Volkswagen.",
  },
  {
    q: "Is the loan based on the ex-showroom or the on-road price?",
    a: "Lenders usually finance a share of the on-road price, which adds registration, insurance and other charges to the ex-showroom price. Ask us for the on-road price of your variant and use it in the calculator for a closer estimate.",
  },
  {
    q: "Can I use my old car's value towards the down payment?",
    a: "Yes. When you exchange your current car, its evaluated value is adjusted against the price of your new Volkswagen, which reduces the amount you need to borrow.",
  },
];

export const EXCHANGE_FAQS: Faq[] = [
  {
    q: "Can I exchange a car that is not a Volkswagen?",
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
    q: "Is there an exchange bonus on new Volkswagen cars?",
    a: "Exchange bonuses run only at certain times and on certain models. When Volkswagen India or Volkswagen Bhubaneswar runs one, it is listed on our offers page with its dates and terms. Ask us about the bonus on the model you want.",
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
    a: "Common add-ons include zero depreciation, engine protection, return to invoice and consumables cover. Which ones suit you depends on the car's age, where you drive and your budget; our team can explain the options in a quote.",
  },
  {
    q: "What should I do after an accident?",
    a: "Make sure everyone is safe, take photos, inform your insurer to register the claim and, for third-party injury or damage, the police. If the car cannot be driven, call Volkswagen roadside assistance, then call our Bhanpur service team for advice on the next step.",
  },
];

export const WARRANTY_FAQS: Faq[] = [
  {
    q: "What warranty does a new Volkswagen come with?",
    a: `New Volkswagen cars in India carry a standard warranty of ${VW_PACKAGE.warranty}, along with ${VW_PACKAGE.freeServices} free services and roadside assistance for ${VW_PACKAGE.roadside}.`,
  },
  {
    q: "Can I extend the warranty?",
    a: "Yes. Volkswagen's 4ever Care extended warranty can be bought before the standard warranty ends. Ask us for the plans and prices that apply to your model and its age.",
  },
  {
    q: "What is the Service Value Package?",
    a: "A prepaid plan for the periodic maintenance in your owner's manual. You pay at today's prices, which protects you against labour and parts price rises while it runs, and it transfers to the next owner if you sell the car.",
  },
  {
    q: "Who do I call if my Volkswagen breaks down?",
    a: "Volkswagen Assistance, the roadside assistance programme, which runs 24x7 across India. The number is in your owner's documents. It handles small repairs on the spot and arranges towing to the nearest authorised workshop when needed.",
  },
];

export const USED_CAR_FAQS: Faq[] = [
  {
    q: "What is Das WeltAuto?",
    a: "Das WeltAuto is Volkswagen's certified pre-owned programme. Cars sold under it are inspected across mechanical, electrical, interior and body parameters, anything outside specification is put right first, and the service record, ownership and odometer are verified.",
  },
  {
    q: "Does a Das WeltAuto car come with a warranty?",
    a: "Yes. Certified cars carry a warranty and roadside assistance, and they are serviced through the same authorised network as a new Volkswagen. Ask us for the exact cover on the car you are looking at.",
  },
  {
    q: "Can I sell my car to you without buying another?",
    a: "Yes. Share the make, model, year and kilometres driven and our team will arrange an evaluation and make you an offer after inspecting the car.",
  },
  {
    q: "Is finance available on pre-owned cars?",
    a: "Yes. Our team can help you apply for a used car loan. Rates and tenure are set by the lender and depend on the car's age and your profile.",
  },
  {
    q: "Which pre-owned cars do you have right now?",
    a: "Stock changes week to week, so we do not list it here. Tell us the model and budget you have in mind and we will let you know what is available and what is arriving.",
  },
];

/** Service questions, built from the current service centres and settings. */
export function serviceFaqs(site: Pick<SiteSettings, "servicePhone">, workshops: Location[]): Faq[] {
  const names = workshops.map((w) => w.name);
  return [
    {
      q: "Where can I get my Volkswagen serviced in Bhubaneswar?",
      a: `At ${names.length === 1 ? `our authorised service centre, ${names[0]}` : `our authorised service centres${names.length ? `: ${names.join(", ")}` : ""}`}. The centre's page has its address, opening hours, directions and a booking form.`,
    },
    {
      q: "How do I book a Volkswagen service?",
      a: `Use the booking form on the service page${site.servicePhone ? `, or call our service team on ${site.servicePhone}` : ""}. Share your model, registration number and the work needed, and our service advisor will call to confirm the slot.`,
    },
    {
      q: "Do you use genuine Volkswagen parts?",
      a: "Yes. Our workshop fits genuine Volkswagen parts, and the work is done by Volkswagen trained technicians to Volkswagen India's processes.",
    },
    {
      q: "Is servicing at an authorised workshop needed to keep my warranty?",
      a: "Your warranty terms are set by Volkswagen India and are in your owner's documents. Servicing on time at an authorised workshop, with genuine parts, keeps a record that the work was done to Volkswagen's schedule.",
    },
    {
      q: "Can I get my car serviced without coming to the workshop?",
      a: "Volkswagen's Mobile Service Unit brings routine jobs to your home or office where it operates. Ask our service team whether it covers your area and the work your car needs; larger repairs need a visit to the workshop.",
    },
  ];
}

/** Questions about the dealership itself, built from the current settings and centres. */
export function dealerFaqs(site: SiteSettings, locations: Location[], models: string[]): Faq[] {
  const contact = [site.salesPhone && `sales on ${site.salesPhone}`, site.servicePhone && `service on ${site.servicePhone}`].filter(Boolean).join(" or ");
  return [
    {
      q: `Is ${site.brandName} an authorised Volkswagen dealer?`,
      a: `Yes. ${site.brandName} is an authorised Volkswagen India dealer in Odisha, with ${networkCounts(locations, { showroom: "sales showroom", workshop: "service centre", joiner: " and " }) || "a showroom and a service centre"} on NH 16 in Bhubaneswar.`,
    },
    {
      q: "Which Volkswagen cars can I buy here?",
      a: `The current Volkswagen India range${models.length ? `: ${models.join(", ")}` : ""}. Each model's page shows its engines, features, safety and the official ex-showroom starting price with the date it was checked.`,
    },
    {
      q: "Are the prices on this website the final price?",
      a: "No. The prices shown are ex-showroom starting prices as published by Volkswagen India on volkswagen.co.in, with the date they were checked. The on-road price adds registration, insurance and other charges and depends on the variant, so ask us for the on-road price of the version you want.",
    },
    {
      q: "How do I pay safely?",
      a: `Pay only at our showroom or through an official channel our team confirms in writing. ${site.brandName} will never ask you to pay into a personal bank account or through an unofficial website.`,
    },
    {
      q: "How do I book a test drive?",
      a: "Choose a model and a preferred time on the test drive page, or use the form on any model page. Our team will call to confirm the slot and the model's availability.",
    },
    {
      q: `How can I contact ${site.brandName}?`,
      a: `Call ${contact || "us"}, message us on WhatsApp${site.salesEmail ? `, or email ${site.salesEmail}` : ""}. You can also leave your number on any page and we will call you back.`,
    },
  ];
}
