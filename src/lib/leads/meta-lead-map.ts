/**
 * Turns a Meta lead ad (instant form) lead, as the Graph API returns it, into a row for the leads table.
 * Pure functions, no database or network, so the mapping is unit-tested (meta-lead-map.test.ts).
 * Fetching, saving and alerts live in meta-leads.ts.
 */
import type { LeadType } from "@/db/schema";
import { normaliseIndianMobile } from "@/lib/format";
import { adPlatform } from "./campaign";
import { leadChannel } from "./channel";

/** Fields requested for every lead. Ad, ad set and campaign names need the token's ads_read permission. */
export const META_LEAD_FIELDS =
  "id,created_time,field_data,form_id,ad_id,ad_name,adset_id,adset_name,campaign_id,campaign_name,platform,is_organic";

export type MetaLead = {
  id: string;
  created_time: string;
  field_data?: { name: string; values?: string[] }[];
  form_id?: string;
  ad_id?: string;
  ad_name?: string;
  adset_id?: string;
  adset_name?: string;
  campaign_id?: string;
  campaign_name?: string;
  /** Where the form was filled in: "fb", "ig" (Meta also uses "messenger" and "audience_network"). */
  platform?: string;
  /** True for forms filled in from an organic post rather than an ad. */
  is_organic?: boolean;
};

export type CatalogueVehicle = { slug: string; name: string };

const NAME_FIELDS = ["full_name", "name"];
const PHONE_FIELDS = ["phone_number", "phone", "mobile_number", "mobile"];
const EMAIL_FIELDS = ["email", "email_address"];
const STANDARD_FIELDS = new Set([...NAME_FIELDS, ...PHONE_FIELDS, ...EMAIL_FIELDS, "first_name", "last_name"]);

/**
 * A lead from Meta's Lead Ads Testing Tool, whose answers read "<test lead: dummy data for full_name>". These are
 * never imported: they are not customers, and the sync would keep bringing them back after they are deleted.
 */
export function isMetaTestLead(lead: Pick<MetaLead, "field_data">) {
  return (lead.field_data ?? []).some((f) => (f.values ?? []).some((v) => /^<test lead: dummy data for /i.test(String(v).trim())));
}

/** Meta's lead time ("2026-11-14T10:20:30+0000") as a Date; now if it can't be read. */
export function metaLeadTime(created: string | undefined) {
  const d = new Date((created ?? "").replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

/** Answers keyed by field name (lowercased), first value only, blanks dropped. */
export function metaAnswers(lead: Pick<MetaLead, "field_data">) {
  const out: Record<string, string> = {};
  for (const f of lead.field_data ?? []) {
    const v = (f.values ?? []).map((x) => String(x).trim()).filter(Boolean).join(", ");
    if (f.name && v) out[f.name.trim().toLowerCase()] = v.slice(0, 300);
  }
  return out;
}

const pick = (answers: Record<string, string>, keys: string[]) => keys.map((k) => answers[k]).find(Boolean);

/** A custom question's field name ("what_are_you_looking_for?") as readable text ("What are you looking for?"). */
export function questionLabel(field: string) {
  const s = field.replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  return s ? s[0].toUpperCase() + s.slice(1) : field;
}

/**
 * The model an ad promotes, from the ad name. Ads are named <model>-…, e.g. "taigun-kv-01" or "tiguan-r-line-reel-01"
 * (docs/utm-guide.md); the longest matching catalogue slug wins, so "tayron-r-line-…" is the Tayron R-Line even if a
 * plain "tayron" model is ever added.
 */
export function vehicleFromAdName(adName: string | undefined, vehicles: CatalogueVehicle[]) {
  const ad = (adName ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!ad) return null;
  let best: CatalogueVehicle | null = null;
  let bestLen = 0;
  for (const v of vehicles) {
    const key = v.slug.replace(/^volkswagen-/, "");
    if ((ad === key || ad.startsWith(`${key}-`)) && key.length > bestLen) {
      best = v;
      bestLen = key.length;
    }
  }
  return best;
}

/**
 * Every Meta lead ad lead is a price request: this site takes no EV enquiries, so "ev_enquiry" (kept in
 * the enum for old rows) is never produced. The arguments stay so a future form question can steer the type.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function metaEnquiryType(_vehicle: CatalogueVehicle | null, _customAnswers: string[]): LeadType {
  return "price_request";
}

/** The touch a Meta lead stands for, in the same tags a Meta ad click carries (docs/utm-guide.md). */
export function metaLeadTouch(lead: MetaLead): Record<string, string> {
  const platform = (lead.platform ?? "").toLowerCase();
  const source = platform === "ig" || platform === "instagram" ? "ig" : platform === "messenger" ? "msg" : platform === "audience_network" ? "an" : "fb";
  const touch: Record<string, string | undefined> = {
    utm_source: source,
    utm_medium: lead.is_organic ? "social" : "paid_social",
    utm_campaign: lead.campaign_name,
    utm_id: lead.campaign_id,
    utm_term: lead.adset_name,
    utm_content: lead.ad_name,
    ad_group: lead.adset_id,
    ad_id: lead.ad_id,
    at: metaLeadTime(lead.created_time).toISOString(),
  };
  return Object.fromEntries(Object.entries(touch).filter((e): e is [string, string] => Boolean(e[1])));
}

/** Everything for the leads row except the lead code, history and timestamps that the importer adds. */
export function metaLeadValues(lead: MetaLead, vehicles: CatalogueVehicle[]) {
  const answers = metaAnswers(lead);
  const custom = Object.entries(answers).filter(([k]) => !STANDARD_FIELDS.has(k));
  const vehicle = vehicleFromAdName(lead.ad_name, vehicles);
  const touch = metaLeadTouch(lead);
  const name =
    pick(answers, NAME_FIELDS) ?? ([answers.first_name, answers.last_name].filter(Boolean).join(" ") || "Meta lead");
  const rawPhone = pick(answers, PHONE_FIELDS) ?? "";
  const email = pick(answers, EMAIL_FIELDS)?.toLowerCase();
  const created = metaLeadTime(lead.created_time);

  return {
    metaLeadId: lead.id,
    enquiryType: metaEnquiryType(vehicle, custom.map(([, v]) => v)),
    name: name.slice(0, 80),
    // Meta verifies the number; a non-Indian one is kept as digits so the team can still see it.
    phone: normaliseIndianMobile(rawPhone) ?? rawPhone.replace(/[^\d+]/g, "").slice(0, 20),
    email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.slice(0, 120) : null,
    vehicleSlug: vehicle?.slug ?? null,
    vehicleName: vehicle?.name ?? null,
    message: custom.length ? custom.map(([k, v]) => `${questionLabel(k)}: ${v}`).join("\n").slice(0, 1000) : null,
    consent: true,
    consentAt: created,
    consentWording: `Meta lead ad form ${lead.form_id ?? ""}`.trim(),
    formId: lead.form_id ? `meta:${lead.form_id}`.slice(0, 60) : "meta",
    campaignName: lead.campaign_name ?? null,
    utmSource: touch.utm_source ?? null,
    utmMedium: touch.utm_medium ?? null,
    utmCampaign: touch.utm_campaign ?? null,
    utmTerm: touch.utm_term ?? null,
    utmContent: touch.utm_content ?? null,
    utmId: touch.utm_id ?? null,
    firstTouch: touch,
    lastTouch: touch,
    channel: leadChannel(touch),
    adPlatform: adPlatform(touch),
    createdAt: created,
  };
}

export type LeadgenBody = {
  object?: string;
  entry?: { id?: string; changes?: { field?: string; value?: { leadgen_id?: string | number; page_id?: string | number; form_id?: string | number } }[] }[];
};

/** The lead IDs in a leadgen webhook body, for our Page only, each once. */
export function leadgenIds(body: LeadgenBody, pageId: string | undefined) {
  const ids = new Set<string>();
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const v = change.value;
      if (change.field !== "leadgen" || !v?.leadgen_id) continue;
      const page = String(v.page_id ?? entry.id ?? "");
      if (pageId && page && page !== pageId) continue;
      ids.add(String(v.leadgen_id));
    }
  }
  return [...ids];
}

/** One line for the lead's history: which form and ad the lead came from. */
export function metaLeadHistoryAction(lead: MetaLead) {
  const parts = [lead.form_id && `form ${lead.form_id}`, lead.ad_name && `ad ${lead.ad_name}`, lead.is_organic && "organic"].filter(Boolean);
  return `Lead received from a Meta lead ad${parts.length ? ` (${parts.join(", ")})` : ""}`;
}
