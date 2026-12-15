/**
 * The campaign naming convention and tracking strings for Google Ads and Meta ads (docs/utm-guide.md).
 * Admin → Campaigns → Link builder uses these; the report reads the same tags back (lib/leads/campaign.ts).
 */

export const CAMPAIGN_OBJECTIVES = [
  { value: "testdrive", label: "Test drive bookings" },
  { value: "leads", label: "Sales enquiries and price requests" },
  { value: "offer", label: "Offer or festive promotion" },
  { value: "launch", label: "New model launch" },
  { value: "exchange", label: "Exchange and finance" },
  { value: "service", label: "Service and after-sales" },
  { value: "awareness", label: "Brand awareness and reach" },
] as const;

export const CAMPAIGN_AUDIENCES = {
  google_ads: [
    { value: "brand", label: "Brand search (Volkswagen Bhubaneswar, Volkswagen showroom near me)" },
    { value: "model", label: "Model search (Taigun price, Virtus on-road price)" },
    { value: "generic", label: "Generic search (best SUV in Bhubaneswar)" },
    { value: "competitor", label: "Competitor search" },
    { value: "pmax", label: "Performance Max" },
    { value: "demandgen", label: "Demand Gen / YouTube" },
    { value: "remarketing", label: "Display remarketing" },
  ],
  meta_ads: [
    { value: "prospecting", label: "New people (interests or broad)" },
    { value: "lookalike", label: "Lookalike of customers or leads" },
    { value: "retargeting", label: "Retargeting (site visitors, video viewers, engagers)" },
    { value: "customers", label: "Existing customer list" },
  ],
} as const;

export type BuilderPlatform = keyof typeof CAMPAIGN_AUDIENCES;

/** One part of a campaign name: lowercase letters, digits and hyphens. Underscores separate the parts. */
export function slugPart(v: string) {
  return v
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

/** "volkswagen-tiguan-r-line" → "tiguan-r-line". */
export const modelPart = (vehicleSlug: string) => slugPart(vehicleSlug.replace(/^volkswagen-/, ""));

/**
 * platform_objective_model_audience_area_yyyy-mm[_extra], for example meta_testdrive_taigun_retargeting_bhubaneswar_2026-11.
 * Use it as the campaign name in Google Ads or Meta Ads Manager, so reports in all three places line up.
 */
export function campaignName(p: { platform: BuilderPlatform; objective: string; model?: string; audience: string; area?: string; month: string; extra?: string }) {
  return [p.platform === "google_ads" ? "google" : "meta", p.objective, p.model || "all-models", p.audience, p.area || "bhubaneswar", p.month, p.extra ?? ""]
    .map(slugPart)
    .filter(Boolean)
    .join("_");
}

/**
 * Google Ads Final URL suffix. With a campaign name, paste it in the campaign's settings (Campaign URL options); without
 * one, in the account settings as the fallback for campaigns that have no suffix of their own. Keep auto-tagging on:
 * the gclid it adds is what Google Ads conversion tracking and GA4 use.
 */
export function googleFinalUrlSuffix(campaign?: string) {
  return [
    "utm_source=google",
    "utm_medium=cpc",
    campaign ? `utm_campaign=${encodeURIComponent(campaign)}` : null,
    "utm_id={campaignid}",
    "utm_term={keyword}",
    "utm_content={creative}",
    "ad_group={adgroupid}",
    "match_type={matchtype}",
    "network={network}",
    "device={device}",
    "placement={placement}",
  ]
    .filter(Boolean)
    .join("&");
}

/** Meta ad URL parameters, the same on every ad. Meta fills in the names and IDs, so the campaign name must follow the convention. */
export const META_URL_PARAMETERS = [
  "utm_source={{site_source_name}}",
  "utm_medium=paid_social",
  "utm_campaign={{campaign.name}}",
  "utm_id={{campaign.id}}",
  "utm_term={{adset.name}}",
  "utm_content={{ad.name}}",
  "ad_group={{adset.id}}",
  "ad_id={{ad.id}}",
  "placement={{placement}}",
].join("&");

/** Tags for links that are not ads: WhatsApp broadcasts, SMS, email, organic social posts, QR codes. */
export const LINK_PRESETS = [
  { id: "whatsapp", label: "WhatsApp broadcast or status", source: "whatsapp", medium: "broadcast" },
  { id: "sms", label: "SMS", source: "sms", medium: "sms" },
  { id: "email", label: "Email", source: "newsletter", medium: "email" },
  { id: "instagram", label: "Instagram bio, post or story (not an ad)", source: "instagram", medium: "social" },
  { id: "facebook", label: "Facebook page post (not an ad)", source: "facebook", medium: "social" },
  { id: "youtube", label: "YouTube video description", source: "youtube", medium: "social" },
  { id: "qr", label: "QR code on print, a poster or a hoarding", source: "print", medium: "qr" },
  { id: "partner", label: "Influencer or partner website", source: "partner", medium: "referral" },
  { id: "custom", label: "Something else", source: "", medium: "" },
] as const;

/** Adds UTM tags to a landing page URL. Empty values are left out. */
export function taggedUrl(base: string, tags: Record<string, string | undefined>) {
  const url = new URL(base);
  for (const [k, v] of Object.entries(tags)) {
    const clean = v?.trim();
    if (clean) url.searchParams.set(k, clean);
  }
  return url.toString();
}

/**
 * The landing URL a click would arrive at, with platform placeholders replaced by example values, so the builder can
 * show how the click will be classified in Admin before any money is spent. Real clicks also carry gclid or fbclid.
 */
export function exampleClick(platform: BuilderPlatform, landingUrl: string, campaign: string) {
  const sample: Record<string, string> =
    platform === "google_ads"
      ? { campaignid: "21000000001", keyword: "volkswagen taigun price bhubaneswar", creative: "700000000001", adgroupid: "160000000001", matchtype: "p", network: "g", device: "m", placement: "" }
      : { site_source_name: "ig", "campaign.name": campaign, "campaign.id": "120200000000001", "adset.name": "retargeting-site-visitors", "ad.name": "taigun-reel-01", "adset.id": "120200000000002", "ad.id": "120200000000003", placement: "Instagram_Reels" };
  const params = (platform === "google_ads" ? googleFinalUrlSuffix(campaign) : META_URL_PARAMETERS).replace(/\{\{?([a-z_.]+)\}?\}/g, (_, k: string) => encodeURIComponent(sample[k] ?? ""));
  const url = new URL(landingUrl);
  for (const [k, v] of new URLSearchParams(params)) if (v) url.searchParams.set(k, v);
  // No gclid or fbclid: a made-up click ID opened on the live site would reach Google Ads and Meta.
  return url.toString();
}
