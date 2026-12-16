// Relative import: scripts load this file outside Next.
import { DEFAULT_OUTCOME_CONVERSIONS, type OutcomeConversions } from "./leads/conversions";

export type SiteSettings = {
  brandName: string;
  dealerName: string;
  tagline: string;
  salesPhone: string;
  servicePhone: string;
  whatsappNumber: string; // sales WhatsApp, international format without +, e.g. 9198XXXXXXXX
  whatsappGreeting: string;
  /** Service team's WhatsApp, used on the service and workshop pages and for service enquiries. Empty means the sales WhatsApp number. */
  serviceWhatsappNumber: string;
  salesEmail: string;
  serviceEmail: string;
  logoUrl: string;
  notifyEmails: string[];
  socials: { facebook?: string; instagram?: string; youtube?: string; x?: string; linkedin?: string };
};

export type TrackingSettings = {
  gtmId: string;
  ga4Id: string;
  metaPixelId: string;
  googleAdsId: string; // AW-XXXXXXXXX
  googleAdsLabels: Partial<Record<string, string>>; // enquiry type -> conversion label
  /** Names of the lead outcomes reported to Google Ads (offline conversion file) and Meta (Conversions API). */
  outcomeConversions: OutcomeConversions;
};

export const HOMEPAGE_SECTION_KEYS = [
  "hero",
  "quickActions",
  "featured",
  "launches",
  "offers",
  "whyUs",
  "dasWeltAuto",
  "locations",
  "testDrive",
  "testimonials",
  "news",
  "contact",
] as const;
export type HomepageSectionKey = (typeof HOMEPAGE_SECTION_KEYS)[number];

export type HomepageSection = {
  key: HomepageSectionKey;
  enabled: boolean;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
};

export type HomepageSettings = {
  heroHeadline: string;
  heroSubline: string;
  sections: HomepageSection[];
};

export const SECTION_LABELS: Record<HomepageSectionKey, string> = {
  hero: "Hero banner",
  quickActions: "Quick actions strip",
  featured: "Featured models",
  launches: "Latest launches",
  offers: "Offers & promotions",
  whyUs: "Why choose Volkswagen Bhubaneswar",
  dasWeltAuto: "Das WeltAuto band",
  locations: "Dealership locations",
  testDrive: "Book a test drive",
  testimonials: "Customer testimonials",
  news: "News & updates",
  contact: "Contact & enquiry",
};

export const DEFAULT_SITE: SiteSettings = {
  brandName: "Volkswagen Bhubaneswar",
  dealerName: "Volkswagen Bhubaneswar",
  tagline: "Authorised Dealer · Volkswagen India",
  salesPhone: "+91 89814 46268",
  servicePhone: "+91 91471 06210",
  whatsappNumber: "918981446268",
  whatsappGreeting: "Hello Volkswagen Bhubaneswar, I would like to know more about Volkswagen cars.",
  serviceWhatsappNumber: "919147106210",
  // Not confirmed by the dealership yet: left empty so no unverified address is published. Set in Admin → Settings.
  salesEmail: "",
  serviceEmail: "",
  logoUrl: "",
  notifyEmails: [],
  socials: {},
};

/** Automatic WhatsApp messages. Credentials live in environment variables, never here. */
export type WhatsAppSettings = {
  enabled: boolean;
  customerConfirmations: boolean;
  teamAlerts: boolean;
  salesRecipients: string[]; // 10-digit mobiles
  serviceRecipients: string[];
  alertLocationNumbers: boolean; // also alert the chosen showroom or workshop's own WhatsApp number
  // On for a send-only number nobody reads: replies get a link to the team's WhatsApp and are emailed to the team.
  // Off when the API runs on the team's own number, where replies reach the team directly.
  notificationOnlyNumber: boolean;
  // Confirmations and team alerts for enquiry types other than test drives and service (price requests, offers, Das WeltAuto,
  // Meta lead ads). Off until Meta approves the enquiry templates.
  enquiryTemplates: boolean;
  // Team alert for each unanswered call to the sales or service IVR. Off until Meta approves the missed-call template.
  missedCallAlerts: boolean;
};

export const DEFAULT_WHATSAPP: WhatsAppSettings = {
  enabled: false,
  customerConfirmations: true,
  teamAlerts: true,
  salesRecipients: [],
  serviceRecipients: [],
  alertLocationNumbers: false,
  notificationOnlyNumber: false,
  enquiryTemplates: false,
  missedCallAlerts: false,
};

/** One IVR provider account. Its API key lives in an environment variable (IVR_SALES_API_KEY / IVR_SERVICE_API_KEY). */
export type IvrLineSettings = {
  /** The IVR numbers customers dial, shown in the admin. Digits only, e.g. 8000000002. */
  numbers: string[];
  /** The IVR menu: key pressed → location slug, so a call is filed under the showroom or workshop the caller chose. */
  menu: Record<string, string>;
  /** The number customers see when the IVR rings them for a click-to-call. Empty turns click-to-call off for the line. */
  clickToCallCallerId: string;
};

export type IvrSettings = {
  /** A call from a number with no lead in the last 30 days creates a lead (sales or after-sales, by the line). */
  createLeads: boolean;
  sales: IvrLineSettings;
  service: IvrLineSettings;
};

/** No IVR is connected for Volkswagen Bhubaneswar yet; set numbers and menus in Admin → Settings when one is. */
export const DEFAULT_IVR: IvrSettings = {
  createLeads: false,
  sales: { numbers: [], menu: {}, clickToCallCallerId: "" },
  service: { numbers: [], menu: {}, clickToCallCallerId: "" },
};

export const DEFAULT_TRACKING: TrackingSettings = {
  gtmId: "",
  ga4Id: "",
  metaPixelId: "",
  googleAdsId: "",
  googleAdsLabels: {},
  outcomeConversions: DEFAULT_OUTCOME_CONVERSIONS,
};

export const DEFAULT_HOMEPAGE: HomepageSettings = {
  heroHeadline: "German engineering, delivered across Odisha",
  heroSubline:
    "Explore the Volkswagen range, from the Taigun and Virtus to the Tayron R-Line, Tiguan R-Line and Golf GTI, with Volkswagen Bhubaneswar.",
  sections: [
    { key: "hero", enabled: true },
    { key: "quickActions", enabled: true },
    { key: "featured", enabled: true, eyebrow: "The range", title: "Five ways into a Volkswagen", subtitle: "Every model runs a turbocharged TSI petrol engine." },
    { key: "whyUs", enabled: true, eyebrow: "Why Volkswagen Bhubaneswar", title: "An authorised dealer, start to finish" },
    { key: "launches", enabled: true, eyebrow: "New arrivals", title: "Latest launches" },
    { key: "offers", enabled: true, eyebrow: "Running scheme", title: "Offers live this month" },
    { key: "dasWeltAuto", enabled: true, eyebrow: "Das WeltAuto", title: "Certified pre-owned, without the guesswork" },
    { key: "locations", enabled: true, eyebrow: "Visit us", title: "Sales at Pahal, service at Bhanpur" },
    { key: "testDrive", enabled: true, eyebrow: "Feel it first-hand", title: "Book a test drive" },
    { key: "testimonials", enabled: true, eyebrow: "Owners", title: "What our customers say" },
    { key: "news", enabled: true, eyebrow: "News", title: "Launches and updates" },
    { key: "contact", enabled: true, eyebrow: "Talk to us", title: "Have a question? We will call you back." },
  ],
};

export type AboutSettings = {
  intro: string;
  body: string; // markdown
};

export const DEFAULT_ABOUT: AboutSettings = {
  intro:
    "Volkswagen Bhubaneswar is an authorised Volkswagen India dealership for Bhubaneswar and Odisha, with a sales showroom at Pahal and a service centre at Bhanpur, both on NH 16.",
  body: `## Our association with Volkswagen India
As an authorised Volkswagen dealer, we sell and service Volkswagen cars to Volkswagen India's processes, with Volkswagen trained technicians and genuine parts.

## Your experience with us
- **Explore:** see the full Volkswagen range and compare variants with our team.
- **Test drive:** book online, at the showroom or at your home in Bhubaneswar and Cuttack.
- **Buy with clarity:** prices from Volkswagen India's published information, with written on-road quotes, exchange evaluation and finance options explained.
- **Own with confidence:** periodic maintenance and repairs at our Bhanpur workshop.

## A customer-first approach
We share prices with their source and date, publish offers only after they have been verified, and contact you only about the enquiries you make.`,
};

/** A CR (customer relations) caller who can own leads: the team directory from the LMS sheets' Note tab. */
export type TeamMember = { name: string; branch: string; phone: string };

/** Lead owners, per team. Admin → Settings → Lead owners; the leads list and lead page offer these names. */
export type LeadTeamSettings = { sales: TeamMember[]; after_sales: TeamMember[] };

export const DEFAULT_LEAD_TEAM: LeadTeamSettings = { sales: [], after_sales: [] };
