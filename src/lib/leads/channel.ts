/**
 * Marketing channel for a lead, from the attribution the site stores (UTM tags, click IDs and the external referrer).
 * Search, Business Profile and AI-assistant visits count as organic: they are what SEO work is measured by.
 */
import { AD_PLATFORM_LABELS, adPlatform, campaignDetails, PAID_MEDIUMS, type TouchLike } from "./campaign";

export const LEAD_CHANNELS = [
  "organic_search",
  "google_business_profile",
  "ai_assistant",
  "paid_search",
  "paid_social",
  "social",
  "whatsapp",
  "email",
  "campaign",
  "referral",
  "phone_call",
  "direct",
] as const;
export type LeadChannel = (typeof LEAD_CHANNELS)[number];

export const CHANNEL_LABELS: Record<LeadChannel, string> = {
  organic_search: "Organic search",
  google_business_profile: "Google Business Profile",
  ai_assistant: "AI assistants",
  paid_search: "Paid search",
  paid_social: "Paid social",
  social: "Social",
  whatsapp: "WhatsApp",
  email: "Email",
  campaign: "Other campaigns",
  referral: "Referral",
  phone_call: "Phone call (IVR)",
  direct: "Direct",
};

/** Channels that organic search work drives: Google and Bing results, the map pack and AI answers. */
export const ORGANIC_CHANNELS: readonly LeadChannel[] = ["organic_search", "google_business_profile", "ai_assistant"];

export type Touch = TouchLike;

const SEARCH_HOSTS = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|yahoo\.com|ecosia\.org|yandex\.[a-z.]+|baidu\.com|search\.brave\.com|startpage\.com)$/;
const AI_HOSTS = /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com|perplexity\.ai|gemini\.google\.com|bard\.google\.com|copilot\.microsoft\.com|claude\.ai|you\.com|meta\.ai|deepseek\.com|grok\.com|phind\.com)$/;
const SOCIAL_HOSTS = /(^|\.)(facebook\.com|fb\.com|instagram\.com|t\.co|twitter\.com|x\.com|linkedin\.com|lnkd\.in|youtube\.com|youtu\.be|pinterest\.[a-z.]+|reddit\.com|threads\.net|quora\.com)$/;
const SOCIAL_SOURCES = /^(facebook|fb|instagram|ig|meta|twitter|x|linkedin|youtube|yt|pinterest|threads|social)$/;
const AI_SOURCES = /^(chatgpt(\.com)?|openai|perplexity(\.ai)?|gemini|copilot|claude(\.ai)?)$/;
const GBP_SOURCES = /^(gbp|gmb|google[-_ ]?(business|business[-_ ]?profile|my[-_ ]?business|maps))$/;

function host(referrer: string | null | undefined) {
  if (!referrer) return "";
  if (referrer.includes("googlequicksearchbox")) return "google.com"; // Google app on Android
  try {
    return new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function leadChannel(t: Touch | null | undefined): LeadChannel {
  if (!t) return "direct";
  const source = (t.utm_source ?? "").trim().toLowerCase();
  const medium = (t.utm_medium ?? "").trim().toLowerCase();
  const ref = host(t.referrer);

  const platform = adPlatform(t);
  if (platform === "google_ads") return "paid_search";
  if (platform === "meta_ads") return "paid_social";
  if (PAID_MEDIUMS.test(medium)) return /social/.test(medium) || SOCIAL_SOURCES.test(source) || SOCIAL_HOSTS.test(ref) ? "paid_social" : "paid_search";
  if (GBP_SOURCES.test(source) || /^(gbp|gmb|local)$/.test(medium)) return "google_business_profile";
  if (AI_SOURCES.test(source) || AI_HOSTS.test(ref)) return "ai_assistant";
  if (source === "whatsapp" || medium === "whatsapp" || /(^|\.)(wa\.me|whatsapp\.com)$/.test(ref)) return "whatsapp";
  if (medium === "email" || /mail/.test(source) || /^mail\./.test(ref)) return "email";
  if (SOCIAL_SOURCES.test(source)) return "social";
  if (source) return medium === "organic" && /^(google|bing)$/.test(source) ? "organic_search" : "campaign";
  if (SEARCH_HOSTS.test(ref)) return "organic_search";
  if (SOCIAL_HOSTS.test(ref) || t.fbclid) return "social";
  if (ref) return "referral";
  return "direct";
}

/** The Business Profile "website" link for a centre, tagged so its visits and enquiries show as Business Profile. */
export function businessProfileUrl(siteUrl: string, slug: string) {
  const campaign = slug.replace(/^tata-(showroom|workshop)-/, "$1-");
  return `${siteUrl}?utm_source=gbp&utm_medium=organic&utm_campaign=${encodeURIComponent(campaign)}`;
}

/** One line for a touch in a lead's journey: "Meta Ads · Instagram · meta_testdrive_…" or "Organic search · google.com". */
export function touchLabel(t: Touch | null | undefined) {
  if (!t) return CHANNEL_LABELS.direct;
  const d = campaignDetails(t);
  if (d.platform) return [AD_PLATFORM_LABELS[d.platform], d.publisher, d.label].filter(Boolean).join(" · ");
  const via = t.utm_source ? [t.utm_source, t.utm_medium].filter(Boolean).join(" / ") : host(t.referrer);
  return [CHANNEL_LABELS[leadChannel(t)], via, t.utm_campaign].filter(Boolean).join(" · ");
}
