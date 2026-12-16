import type { banners, locations, offers, posts, seoPages } from "../schema";
import { VERIFIED_ON } from "./types";

type Insert<T extends { $inferInsert: unknown }> = T["$inferInsert"];

/**
 * Volkswagen Bhubaneswar's two centres, as confirmed by the dealership in September 2026. Map pins, email and the
 * Google review link were not supplied: they stay empty, and the admin setup checklist asks for them.
 */
export const seedLocations: Insert<typeof locations>[] = [
  {
    slug: "volkswagen-showroom-pahal",
    name: "Volkswagen Showroom, Pahal",
    type: "showroom",
    description:
      "Volkswagen Bhubaneswar's sales showroom on NH 16 at Pahal, near the HP petrol pump. See the full Volkswagen range, take a test drive and talk to our team about finance, exchange and insurance.",
    addressLine: "Plot No. 4, Near HP Petrol Pump, National Highway 16",
    locality: "Pahal",
    city: "Bhubaneswar",
    state: "Odisha",
    pincode: "752101",
    phone: "+91 89814 46268",
    whatsapp: "918981446268",
    facilities: ["New car sales", "Test drives", "Finance and exchange assistance", "Insurance", "Das WeltAuto enquiries"],
    hours: [
      { days: "Monday to Saturday", hours: "10:00 AM to 7:00 PM" },
      { days: "Sunday", hours: "10:00 AM to 6:30 PM" },
    ],
    areasServed: ["Bhubaneswar", "Pahal", "Rasulgarh", "Patia", "Chandrasekharpur", "Cuttack", "Khordha", "Jatni", "Puri"],
    localInfo: `## Getting here
The showroom is on National Highway 16 at Pahal, near the HP petrol pump, on the stretch between Bhubaneswar and Cuttack.

## Good to know
- Test drives can also be arranged at your home or office in Bhubaneswar and Cuttack.
- For servicing after you buy, our [Bhanpur service centre](/locations/volkswagen-service-bhanpur) is also on NH 16.`,
    isVerified: false,
    sortOrder: 10,
    seoTitle: "Volkswagen Showroom in Bhubaneswar (Pahal, NH 16)",
    seoDescription:
      "Visit the Volkswagen Bhubaneswar showroom at Pahal on NH 16. Explore the Taigun, Virtus, Tayron R-Line, Tiguan R-Line and Golf GTI, and book a test drive.",
  },
  {
    slug: "volkswagen-service-bhanpur",
    name: "Volkswagen Service Centre, Bhanpur",
    type: "workshop",
    description:
      "Volkswagen Bhubaneswar's authorised service centre on NH 16 at Bhanpur, Gopalpur, for periodic maintenance and repairs with Volkswagen trained technicians and genuine parts.",
    addressLine: "National Highway 16, Bhanpur, Gopalpur",
    locality: "Bhanpur",
    city: "Bhubaneswar",
    state: "Odisha",
    pincode: "753011",
    phone: "+91 91471 06210",
    whatsapp: "919147106210",
    facilities: ["Periodic maintenance", "General repairs", "Genuine Volkswagen parts"],
    hours: [
      { days: "Monday to Saturday", hours: "9:30 AM to 6:30 PM" },
      { days: "Sunday", hours: "Closed" },
    ],
    areasServed: ["Bhubaneswar", "Bhanpur", "Gopalpur", "Cuttack", "Khordha"],
    localInfo: `## Getting here
The service centre is on National Highway 16 at Bhanpur, Gopalpur.

## Good to know
- Book ahead by phone or WhatsApp so your slot is ready when you arrive.
- Closed on Sundays.`,
    isVerified: false,
    sortOrder: 20,
    seoTitle: "Volkswagen Service Centre in Bhubaneswar (Bhanpur)",
    seoDescription:
      "Book a Volkswagen service at the authorised Bhanpur service centre on NH 16, Bhubaneswar: periodic maintenance, repairs and genuine Volkswagen parts.",
  },
];

/** Hero banners without images: the studio render is shown until official banners are uploaded in Admin → Banners. */
export const seedBanners: Insert<typeof banners>[] = [
  {
    eyebrow: "Best seller",
    title: "Volkswagen Taigun",
    subtitle: "The 5-star Global NCAP SUV with TSI turbo petrol power.",
    vehicleSlug: "volkswagen-taigun",
    ctaLabel: "Explore Taigun",
    ctaHref: "/cars/volkswagen-taigun",
    secondaryCtaLabel: "Book a Test Drive",
    secondaryCtaHref: "/test-drive?model=volkswagen-taigun",
    theme: "dark",
    sortOrder: 10,
  },
  {
    eyebrow: "New",
    title: "Volkswagen Tayron R-Line",
    subtitle: "Locally assembled, with 4MOTION all-wheel drive and a choice of five or seven seats.",
    vehicleSlug: "volkswagen-tayron-r-line",
    ctaLabel: "Explore Tayron",
    ctaHref: "/cars/volkswagen-tayron-r-line",
    secondaryCtaLabel: "Book a Test Drive",
    secondaryCtaHref: "/test-drive?model=volkswagen-tayron-r-line",
    theme: "dark",
    sortOrder: 20,
  },
  {
    eyebrow: "The sedan, redefined",
    title: "Volkswagen Virtus",
    subtitle: "5-star Global NCAP rated, with the largest boot in its class.",
    vehicleSlug: "volkswagen-virtus",
    ctaLabel: "Explore Virtus",
    ctaHref: "/cars/volkswagen-virtus",
    secondaryCtaLabel: "Book a Test Drive",
    secondaryCtaHref: "/test-drive?model=volkswagen-virtus",
    theme: "dark",
    sortOrder: 30,
  },
];

/** A draft only. Offers show on the site after the dealership publishes and verifies them with real dates. */
export const seedOffers: Insert<typeof offers>[] = [
  {
    slug: "example-exchange-offer",
    title: "Example: Exchange offer (draft)",
    subtitle: "Replace this draft with a verified campaign before publishing.",
    description:
      "Describe the benefit exactly as approved by Volkswagen India and the dealership, including eligible models and the benefit amount.",
    offerType: "exchange",
    vehicleSlugs: [],
    validFrom: VERIFIED_ON,
    validTo: VERIFIED_ON,
    terms: "Enter the approved terms and conditions here.",
    isPublished: false,
    isVerified: false,
  },
];

const NEWS_SOURCE = "https://www.volkswagen.co.in/en/discover-volkswagen/news/news-and-updates.html";

/**
 * News and ownership posts, rewritten from the previous site's articles (Volkswagen India announcements as publicly
 * reported, September 2026). Markdown: `##` headings, lists and site-relative links are rendered by src/lib/markdown.ts.
 */
export const seedPosts: Insert<typeof posts>[] = [
  {
    slug: "tayron-r-line-arrives-in-bhubaneswar",
    title: "The Tayron R-Line arrives in Bhubaneswar",
    excerpt:
      "Volkswagen's locally assembled premium SUV brings 4MOTION all wheel drive and a choice of 5 or 7 seats. Bookings are open at our Pahal showroom.",
    category: "Launches",
    sourceUrl: NEWS_SOURCE,
    isPublished: true,
    publishedAt: "2026-09-02",
    content: `The [Volkswagen Tayron R-Line](/cars/volkswagen-tayron-r-line) is now available to book through our Pahal showroom on NH 16. It is Volkswagen's locally assembled premium SUV, offered in both five and seven seat layouts, with a 2.0 litre TSI producing 204 PS driving all four wheels through a seven speed DSG.

## Three rows that actually work

For Odisha buyers, the interesting part is what the third row does for a family that also drives long highway stretches. The last row folds flat into the floor, which turns a seven seater into a genuinely large load carrier when you need it.

- Choose five or seven seats at booking
- Third row folds flat into the floor
- Up to 1,905 litres of load space with the seats folded

## 4MOTION for monsoon roads

All wheel drive reads grip continuously and sends torque where it holds. On wet roads between Bhubaneswar and the ghats, that is a real margin rather than a line on a brochure.

## IQ.DRIVE on long runs

The Tayron carries IQ.DRIVE, Volkswagen's Level 2 driver assistance suite, including adaptive cruise control, lane assist and front assist. On a four hour run to Sambalpur, that changes how tiring the drive is.

## Book a drive

Speak to our team for allocation, colour availability and a written on-road quote, or [book a Tayron R-Line test drive](/test-drive?model=volkswagen-tayron-r-line) at Pahal or at your home in Bhubaneswar and Cuttack.`,
  },
  {
    slug: "performance-line-variants-taigun-virtus",
    title: "Performance Line variants widen the Taigun and Virtus range",
    excerpt:
      "Volkswagen India has extended its Performance Line across more Taigun and Virtus variants, making the GT character available at more price points.",
    category: "Launches",
    sourceUrl: NEWS_SOURCE,
    isPublished: true,
    publishedAt: "2026-08-14",
    content: `Volkswagen India has broadened its Performance Line, bringing GT styling and equipment to more variants of the [Taigun](/cars/volkswagen-taigun) and the [Virtus](/cars/volkswagen-virtus). For buyers in Bhubaneswar, it means the sportier look no longer requires jumping to the top of the range.

## Virtus: Chrome or Sport

The Virtus continues to be offered in two design lines:

- **Chrome**, the understated one, with brightwork and a formal presence
- **Sport**, which carries the GT identity with darker detailing

## New colours

New colours have also entered the range, including Lava Blue across variants, and a Matte Carbon Steel Grey finish on GT Plus trims of the Taigun.

## Check stock before you book

Specific colour and variant pairings move quickly, so ask us which combinations are in stock before you book. You can [compare the Taigun and Virtus](/compare) side by side, or [book a test drive of both](/test-drive) on the same visit to our Pahal showroom.`,
  },
  {
    slug: "what-the-four-year-warranty-actually-covers",
    title: "What Volkswagen's four year warranty actually covers",
    excerpt:
      "Four years or 1,00,000 km, three free services and four years of roadside assistance. Here is what that means in practice for an owner in Odisha.",
    category: "Ownership",
    sourceUrl: NEWS_SOURCE,
    isPublished: true,
    publishedAt: "2026-07-28",
    content: `Volkswagen's standard package in India runs to four years or 1,00,000 km, whichever comes first, along with three free services and four years of roadside assistance. That is longer than several competitors offer as standard, and it matters most in years three and four, when component costs start to appear.

## The package at a glance

- **Warranty:** 4 years or 1,00,000 km, whichever comes first
- **Free services:** 3
- **Roadside assistance:** 4 years, 24x7, anywhere in India

## Roadside assistance

Roadside assistance is the part owners underrate until they need it. It runs 24x7 and covers you anywhere in the country, so a breakdown on the way to Puri or beyond Sambalpur is a phone call rather than a problem.

## The Service Value Package

The Service Value Package sits alongside the warranty and covers periodic maintenance at today's prices. Since it protects against both labour and parts inflation, it usually works out cheaper than paying service by service, and it transfers to the next owner if you sell.

## Check your cover

If you are unsure what your car is currently covered for, send us the registration number and we will check it against the service record. Servicing is done at our [Bhanpur service centre](/service) on NH 16.`,
  },
  {
    slug: "das-weltauto-certified-pre-owned",
    title: "Das WeltAuto: what certification actually involves",
    excerpt:
      "Volkswagen's certified pre owned programme runs a multi point inspection, verifies history and adds a warranty. Here is how a car earns the badge.",
    category: "Ownership",
    sourceUrl: NEWS_SOURCE,
    isPublished: true,
    publishedAt: "2026-07-05",
    content: `Das WeltAuto is Volkswagen's certified pre owned programme, and the certification is not a sticker. Here is how a car earns the badge.

## Inspection first

A car is inspected across mechanical, electrical, interior and body parameters before it can be sold under the badge, and anything outside specification is put right first.

## History, verified

History is verified rather than described. Service record, ownership and odometer are all checked, which removes the part of used car buying that most people find uncomfortable.

## Warranty and service

Certified cars carry a warranty and roadside assistance, and they are serviced through the same authorised network as a new car, including our [Bhanpur service centre](/service). You are buying into the ownership experience, not just the vehicle.

## Find a car

Tell us the model and budget you have in mind on our [used cars page](/used-cars) and we will let you know what is available and what is arriving. Selling instead? Ask for an [exchange valuation](/exchange).`,
  },
];

/** Title and description overrides for every static public page (editable in Admin, SEO). */
export const seedSeoPages: Insert<typeof seoPages>[] = [
  {
    path: "/",
    title: "Volkswagen Bhubaneswar | Authorised VW Dealer, Odisha",
    description:
      "Authorised Volkswagen dealer in Bhubaneswar, Odisha. Explore the Taigun, Virtus, Tayron R-Line, Tiguan R-Line and Golf GTI, then book a test drive or service.",
  },
  {
    path: "/cars",
    title: "Volkswagen Cars & Prices in Bhubaneswar",
    description:
      "All five Volkswagen models on sale in Bhubaneswar: Taigun, Virtus, Tayron R-Line, Tiguan R-Line and Golf GTI. Compare price, engines and safety, then drive one.",
  },
  {
    path: "/compare",
    title: "Compare Volkswagen Cars Side by Side | Bhubaneswar",
    description:
      "Compare Volkswagen models side by side: ex-showroom price, engines, power, mileage, boot space and safety. Shortlist up to three and get an on-road quote.",
  },
  {
    path: "/offers",
    title: "Volkswagen Offers & Schemes in Bhubaneswar",
    description:
      "Current Volkswagen offers at Volkswagen Bhubaneswar, shown only once verified with validity dates and terms. Ask our team for the running scheme in writing.",
  },
  {
    path: "/test-drive",
    title: "Book a Volkswagen Test Drive in Bhubaneswar",
    description:
      "Book a free Volkswagen test drive at our Pahal showroom on NH 16, or at your home or office in Bhubaneswar and Cuttack. Pick a model and a slot online.",
  },
  {
    path: "/finance",
    title: "Volkswagen Car Loan & EMI Calculator | Bhubaneswar",
    description:
      "Work out your Volkswagen EMI and get car loan help in Bhubaneswar from banks and NBFCs, plus Volkswagen Secure buy back plans. Our finance desk does the rest.",
  },
  {
    path: "/exchange",
    title: "Exchange Your Car for a Volkswagen | Bhubaneswar",
    description:
      "Trade in your current car of any brand for a new Volkswagen in Bhubaneswar. Get a free valuation, paperwork handled and the value adjusted against your price.",
  },
  {
    path: "/insurance",
    title: "Volkswagen Car Insurance & Renewal | Bhubaneswar",
    description:
      "New Volkswagen insurance and renewals arranged by Volkswagen Bhubaneswar, with zero depreciation and engine protection options and claim support at Bhanpur.",
  },
  {
    path: "/accessories",
    title: "Genuine Volkswagen Accessories in Bhubaneswar",
    description:
      "Genuine Volkswagen accessories and parts for your Taigun, Virtus, Tayron or Tiguan, supplied and fitted by trained technicians at Volkswagen Bhubaneswar.",
  },
  {
    path: "/used-cars",
    title: "Das WeltAuto Certified Used Cars, Bhubaneswar",
    description:
      "Buy or sell a used car through Das WeltAuto at Volkswagen Bhubaneswar: multi point inspection, verified history, warranty and roadside assistance included.",
  },
  {
    path: "/service",
    title: "Volkswagen Service Centre in Bhubaneswar (Bhanpur)",
    description:
      "Book a Volkswagen service at our authorised Bhanpur service centre on NH 16, Bhubaneswar: periodic maintenance, repairs, genuine parts and trained technicians.",
  },
  {
    path: "/locations",
    title: "Volkswagen Showroom & Service Centre, Bhubaneswar",
    description:
      "Find Volkswagen Bhubaneswar: the sales showroom at Pahal and the service centre at Bhanpur, both on NH 16, with opening hours, phone numbers and directions.",
  },
  {
    path: "/about",
    title: "About Volkswagen Bhubaneswar | Authorised Dealer",
    description:
      "Volkswagen Bhubaneswar is an authorised Volkswagen India dealer serving Odisha, with a sales showroom at Pahal and an authorised service centre at Bhanpur.",
  },
  {
    path: "/contact",
    title: "Contact Volkswagen Bhubaneswar | Sales & Service",
    description:
      "Call +91 89814 46268 for sales or +91 91471 06210 for service, message us on WhatsApp, or send an enquiry to Volkswagen Bhubaneswar on NH 16, Odisha.",
  },
  {
    path: "/news",
    title: "Volkswagen News & Launches | Volkswagen Bhubaneswar",
    description:
      "Volkswagen India launches, ownership guides and showroom updates from Volkswagen Bhubaneswar, written for car buyers and owners in Bhubaneswar and Odisha.",
  },
  {
    path: "/faq",
    title: "Volkswagen Buying & Service FAQs | Bhubaneswar",
    description:
      "Answers on Volkswagen prices, on-road cost, test drives, finance, exchange, warranty and servicing in Bhubaneswar and Odisha, from Volkswagen Bhubaneswar.",
  },
];
