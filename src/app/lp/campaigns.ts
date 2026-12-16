import type { Faq, LeadType } from "@/db/schema";

/**
 * Paid campaign landing pages at /lp/[slug]. The slug is the campaign key: leads from these pages carry
 * formId "lp-<slug>" and sourcePage "/lp/<slug>", next to the UTM and click IDs captured by AttributionCapture.
 * Copy here holds no prices, discounts or specifications: those come from the live vehicle and offer records,
 * so an ad never promises a figure the dealership has not verified.
 */
export type Campaign = {
  slug: string;
  /** Vehicle slug this campaign promotes, when it is a single model campaign. */
  vehicleSlug?: string;
  headline: string;
  subheadline: string;
  /** Used for the points list when the campaign has no vehicle (the vehicle's own highlights are used otherwise). */
  points?: string[];
  enquiryType: LeadType;
  fields: ("vehicle" | "date" | "time" | "location")[];
  formHeading: string;
  ctaLabel: string;
  faqs: Faq[];
  metaTitle: string;
  metaDescription: string;
};

export const COMMON_FAQS: Faq[] = [
  {
    q: "When will someone call me?",
    a: "Our sales team calls you back during showroom hours. If you send the form after hours, we call you the next working day.",
  },
  {
    q: "Is there any cost or obligation?",
    a: "No. Asking for a price, an offer or a test drive is free, and there is no obligation to buy.",
  },
  {
    q: "Do you deliver outside Bhubaneswar?",
    a: "Yes. We sell to buyers across Odisha, including Cuttack, Puri, Khordha, Berhampur, Balasore, Angul and Rourkela, and our team explains registration and delivery for your town.",
  },
];

export const campaigns: Campaign[] = [
  {
    slug: "volkswagen-offers",
    headline: "Volkswagen offers in Bhubaneswar",
    subheadline: "Get this month's benefits, the on-road price and EMI options on any Volkswagen in one call from our sales team.",
    points: [
      "The running offer on your model and variant, in writing",
      "On-road price for Odisha with every charge listed",
      "Exchange valuation for your current car, any brand",
      "Car loan and Volkswagen Secure options explained",
    ],
    enquiryType: "offer",
    fields: ["vehicle"],
    formHeading: "Get this month's offer",
    ctaLabel: "Get the offer",
    faqs: [
      {
        q: "What offers are running on Volkswagen cars?",
        a: "Benefits change every month and depend on the model, variant and stock. Send the form and we share the current figure on the car you want, with the on-road price.",
      },
      ...COMMON_FAQS,
    ],
    metaTitle: "Volkswagen Offers in Bhubaneswar | Get This Month's Price",
    metaDescription: "This month's Volkswagen offers in Bhubaneswar on the Taigun, Virtus, Tayron R-Line and more. Get the on-road price, exchange value and EMI options.",
  },
  {
    slug: "taigun",
    vehicleSlug: "volkswagen-taigun",
    headline: "Volkswagen Taigun in Bhubaneswar",
    subheadline: "Get the Taigun's on-road price, this month's benefit and a test drive slot in one call.",
    enquiryType: "price_request",
    fields: ["vehicle"],
    formHeading: "Get the Taigun price",
    ctaLabel: "Get Taigun price",
    faqs: COMMON_FAQS,
    metaTitle: "Volkswagen Taigun Price & Offers in Bhubaneswar",
    metaDescription: "Volkswagen Taigun in Bhubaneswar: get the on-road price, this month's benefit and EMI options, and book a test drive at our Pahal showroom.",
  },
  {
    slug: "virtus",
    vehicleSlug: "volkswagen-virtus",
    headline: "Volkswagen Virtus in Bhubaneswar",
    subheadline: "Get the Virtus on-road price, this month's benefit and a test drive slot in one call.",
    enquiryType: "price_request",
    fields: ["vehicle"],
    formHeading: "Get the Virtus price",
    ctaLabel: "Get Virtus price",
    faqs: COMMON_FAQS,
    metaTitle: "Volkswagen Virtus Price & Offers in Bhubaneswar",
    metaDescription: "Volkswagen Virtus in Bhubaneswar: get the on-road price, this month's benefit and EMI options, and book a test drive at our Pahal showroom.",
  },
  {
    slug: "tayron",
    vehicleSlug: "volkswagen-tayron-r-line",
    headline: "Volkswagen Tayron R-Line in Bhubaneswar",
    subheadline: "Request a demonstration and the on-road price of Volkswagen's five or seven seat SUV.",
    enquiryType: "price_request",
    fields: ["vehicle"],
    formHeading: "Request a Tayron demonstration",
    ctaLabel: "Request a callback",
    faqs: COMMON_FAQS,
    metaTitle: "Volkswagen Tayron R-Line Price in Bhubaneswar | Book a Demo",
    metaDescription: "Volkswagen Tayron R-Line in Bhubaneswar: request a demonstration, the on-road price and finance options from our sales team.",
  },
  {
    slug: "tiguan",
    vehicleSlug: "volkswagen-tiguan-r-line",
    headline: "Volkswagen Tiguan R-Line in Bhubaneswar",
    subheadline: "Imported in limited numbers. Request a demonstration, the on-road price and the current allocation.",
    enquiryType: "vehicle_enquiry",
    fields: ["vehicle"],
    formHeading: "Request a Tiguan demonstration",
    ctaLabel: "Request a callback",
    faqs: [
      {
        q: "Is the Tiguan R-Line available in Bhubaneswar?",
        a: "Yes. It is imported as a completely built unit with a limited allocation, so we confirm availability and the waiting period when we call you back.",
      },
      ...COMMON_FAQS,
    ],
    metaTitle: "Volkswagen Tiguan R-Line Price in Bhubaneswar | Book a Demo",
    metaDescription: "Volkswagen Tiguan R-Line in Bhubaneswar: request a demonstration, the on-road price and the current allocation from our sales team.",
  },
  {
    slug: "golf-gti",
    vehicleSlug: "volkswagen-golf-gti",
    headline: "Volkswagen Golf GTI in Bhubaneswar",
    subheadline: "India gets the Golf GTI in limited numbers. Check the current allocation and how to book.",
    enquiryType: "vehicle_enquiry",
    fields: ["vehicle"],
    formHeading: "Check Golf GTI availability",
    ctaLabel: "Check availability",
    faqs: [
      {
        q: "What is the waiting period for the Golf GTI?",
        a: "The Golf GTI is imported in limited numbers, so the waiting period depends on the current allocation. Send the form and we tell you where the queue stands.",
      },
      ...COMMON_FAQS,
    ],
    metaTitle: "Volkswagen Golf GTI Price & Booking in Bhubaneswar",
    metaDescription: "Book the Volkswagen Golf GTI in Bhubaneswar. Check the current India allocation, the on-road price and how to book with our sales team.",
  },
  {
    slug: "test-drive",
    headline: "Book a Volkswagen test drive in Bhubaneswar",
    subheadline: "Pick a model and a time. Drive it from our Pahal showroom, or ask for a test drive at your home or office.",
    points: [
      "Every current Volkswagen: Taigun, Virtus, Tayron R-Line, Tiguan R-Line and Golf GTI",
      "No cost and no obligation to buy",
      "A product expert answers your questions on the drive",
      "Exchange valuation of your current car on the same visit",
    ],
    enquiryType: "test_drive",
    fields: ["vehicle", "location", "date", "time"],
    formHeading: "Book your test drive",
    ctaLabel: "Book test drive",
    faqs: COMMON_FAQS,
    metaTitle: "Book a Volkswagen Test Drive in Bhubaneswar",
    metaDescription: "Book a free Volkswagen test drive in Bhubaneswar: Taigun, Virtus, Tayron R-Line, Tiguan R-Line or Golf GTI. No cost, no obligation.",
  },
];

export const campaignBySlug = (slug: string) => campaigns.find((c) => c.slug === slug);
