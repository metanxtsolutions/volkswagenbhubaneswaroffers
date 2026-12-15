/**
 * Ad platform and campaign details for a touch (see lib/attribution.ts), from the tags in docs/utm-guide.md:
 * Google Ads clicks carry gclid plus the Final URL suffix, Meta ads carry the URL parameters set on each ad.
 * Relative imports only: the database schema imports this file and scripts run it outside Next.
 */
import type { TouchKey } from "../attribution";

export type TouchLike = { [K in TouchKey]?: string | null };

export const AD_PLATFORMS = ["google_ads", "meta_ads"] as const;
export type AdPlatform = (typeof AD_PLATFORMS)[number];

export const AD_PLATFORM_LABELS: Record<AdPlatform, string> = { google_ads: "Google Ads", meta_ads: "Meta Ads" };

export const PAID_MEDIUMS = /^(cpc|ppc|cpm|cpv|paid|paid[-_ ]?(search|social|media)|sem|display|ads?|social[-_ ]?paid)$/;
/** utm_source values for Meta ads, including Meta's {{site_source_name}} (fb, ig, msg, an). */
const META_SOURCES = /^(facebook|fb|instagram|ig|meta|messenger|msg|an|audience[-_ ]?network|threads|th)$/;
const GOOGLE_SOURCES = /^(google|adwords|google[-_ ]?ads|youtube|yt)$/;

const META_PUBLISHERS: Record<string, string> = {
  fb: "Facebook",
  facebook: "Facebook",
  ig: "Instagram",
  instagram: "Instagram",
  msg: "Messenger",
  messenger: "Messenger",
  an: "Audience Network",
  th: "Threads",
  threads: "Threads",
};
/** Google Ads {network} values. */
const GOOGLE_NETWORKS: Record<string, string> = {
  g: "Google Search",
  s: "Search partners",
  d: "Display",
  ytv: "YouTube",
  yts: "YouTube search",
  vp: "Video partners",
  x: "Performance Max",
};
const DEVICES: Record<string, string> = { m: "Mobile", t: "Tablet", c: "Computer" };
const MATCH_TYPES: Record<string, string> = { e: "Exact", p: "Phrase", b: "Broad" };

const lower = (v?: string | null) => (v ?? "").trim().toLowerCase();
const value = (v?: string | null) => (v && v.trim() ? v.trim() : null);

/** Which ad platform a touch came from, or null for anything that is not a paid Google or Meta click. */
export function adPlatform(t: TouchLike | null | undefined): AdPlatform | null {
  if (!t) return null;
  // Google adds these to every ad click (gad_source survives when iOS strips gclid).
  if (t.gclid || t.gbraid || t.wbraid || t.gad_source || t.gad_campaignid) return "google_ads";
  if (!PAID_MEDIUMS.test(lower(t.utm_medium))) return null;
  const source = lower(t.utm_source);
  if (META_SOURCES.test(source)) return "meta_ads";
  if (GOOGLE_SOURCES.test(source)) return "google_ads";
  // fbclid alone also comes from ordinary Facebook and Instagram posts, so it counts only with a paid medium.
  if (t.fbclid) return "meta_ads";
  return null;
}

/** Grouping key for a lead whose ad click carried no campaign name or ID. */
export const UNTAGGED_CAMPAIGN = "(not tagged)";

export type CampaignDetails = {
  platform: AdPlatform | null;
  /** utm_campaign as tagged. */
  campaign: string | null;
  campaignId: string | null;
  /** Stable key for grouping and the Leads filter: the name, else "id:<campaign ID>", else UNTAGGED_CAMPAIGN. */
  key: string;
  label: string;
  /** Meta ad set name, or Google ad group ID. */
  adGroup: string | null;
  /** Meta ad name, or Google ad ID. */
  ad: string | null;
  /** Google search keyword. */
  keyword: string | null;
  /** Facebook, Instagram…, or the Google network (Search, Display, YouTube…). */
  publisher: string | null;
  placement: string | null;
  device: string | null;
  matchType: string | null;
};

export function campaignKey(campaign: string | null, campaignId: string | null) {
  return campaign ?? (campaignId ? `id:${campaignId}` : UNTAGGED_CAMPAIGN);
}

export function campaignLabel(key: string) {
  if (key === UNTAGGED_CAMPAIGN) return "No campaign tag";
  return key.startsWith("id:") ? `Campaign ID ${key.slice(3)}` : key;
}

/** "Instagram_Stories" → "Instagram Stories". */
const words = (v: string) => v.replace(/[_+]+/g, " ").replace(/\s+/g, " ").trim();

export function campaignDetails(t: TouchLike | null | undefined): CampaignDetails {
  const platform = adPlatform(t);
  const campaign = value(t?.utm_campaign);
  const campaignId = value(t?.utm_id) ?? value(t?.gad_campaignid);
  const key = campaignKey(campaign, campaignId);
  const base = { platform, campaign, campaignId, key, label: campaignLabel(key), keyword: null, device: null, matchType: null };
  if (!t) return { ...base, adGroup: null, ad: null, publisher: null, placement: null };

  if (platform === "meta_ads") {
    return {
      ...base,
      adGroup: value(t.utm_term) ?? (value(t.ad_group) ? `Ad set ${t.ad_group}` : null),
      ad: value(t.utm_content) ?? (value(t.ad_id) ? `Ad ${t.ad_id}` : null),
      publisher: META_PUBLISHERS[lower(t.utm_source)] ?? null,
      placement: value(t.placement) ? words(t.placement!) : null,
    };
  }
  if (platform === "google_ads") {
    const content = value(t.utm_content);
    return {
      ...base,
      adGroup: value(t.ad_group) ? `Ad group ${t.ad_group}` : null,
      ad: content && /^\d+$/.test(content) ? `Ad ${content}` : content,
      keyword: value(t.utm_term),
      publisher: GOOGLE_NETWORKS[lower(t.network)] ?? null,
      placement: value(t.placement),
      device: DEVICES[lower(t.device)] ?? value(t.device),
      matchType: MATCH_TYPES[lower(t.match_type)] ?? value(t.match_type),
    };
  }
  return { ...base, adGroup: value(t.utm_term), ad: value(t.utm_content), publisher: null, placement: null };
}
