// Relative imports only: scripts load this file outside Next.

/**
 * The dealership's identity in one place. Everything that names the business, the manufacturer or the market reads
 * from here (or from Admin → Settings, which is seeded from DEFAULT_SITE in settings-types.ts), so a rename touches
 * one file.
 */
export const BRAND = {
  /** Public brand used in titles, schema `name`, footer and llms.txt. */
  name: "Volkswagen Bhubaneswar",
  /** Registered dealership name. Replace once the dealership confirms its legal entity name. */
  legalName: "Volkswagen Bhubaneswar",
  oem: "Volkswagen",
  oemCountryName: "Volkswagen India",
  oemSite: "https://www.volkswagen.co.in/",
  /** Lead ID prefix: VWB-S-2612-0001 (sales), VWB-AS-2612-0001 (after-sales). */
  leadPrefix: "VWB",
  city: "Bhubaneswar",
  state: "Odisha",
  country: "IN",
  /** Areas named in schema `areaServed` and llms.txt. */
  areasServed: ["Bhubaneswar", "Cuttack", "Khordha", "Puri", "Odisha"],
  domain: "volkswagenbhubaneswaroffers.in",
} as const;

export const SESSION_COOKIE_NAME = "vwb_admin";
