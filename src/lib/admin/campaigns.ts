import type { Lead } from "@/db/schema";
import type { Touch } from "@/lib/attribution";
import { add, emptyFunnel, landingPath, type Funnel } from "@/lib/admin/growth";
import { AD_PLATFORMS, campaignDetails, UNTAGGED_CAMPAIGN, type AdPlatform, type CampaignDetails, type TouchLike } from "@/lib/leads/campaign";

export type CampaignRow = Pick<
  Lead,
  | "enquiryType"
  | "status"
  | "channel"
  | "adPlatform"
  | "utmSource"
  | "utmMedium"
  | "utmCampaign"
  | "utmId"
  | "utmTerm"
  | "utmContent"
  | "gclid"
  | "fbclid"
  | "referrer"
  | "landingPage"
  | "lastTouch"
  | "firstTouch"
  | "journey"
  | "vehicleName"
  | "locationName"
>;

/** A lead's last touch: every tag saved with it, with the indexed columns taking precedence (older leads have only those). */
export function leadTouch(r: Omit<CampaignRow, "enquiryType" | "status" | "channel" | "adPlatform" | "firstTouch" | "journey" | "vehicleName" | "locationName">): TouchLike {
  const cols: TouchLike = {
    utm_source: r.utmSource,
    utm_medium: r.utmMedium,
    utm_campaign: r.utmCampaign,
    utm_id: r.utmId,
    utm_term: r.utmTerm,
    utm_content: r.utmContent,
    gclid: r.gclid,
    fbclid: r.fbclid,
    referrer: r.referrer,
    landing_page: r.landingPage,
  };
  return { ...(r.lastTouch ?? {}), ...Object.fromEntries(Object.entries(cols).filter(([, v]) => v)) };
}

/**
 * The campaign a lead is credited to (its last touch), on the ad platform saved with the lead. The Leads filter uses
 * that saved value too, so a campaign's lead count and its "View leads" list always agree.
 */
export function leadCampaign(r: CampaignRow): CampaignDetails {
  const d = campaignDetails(leadTouch(r));
  return d.platform === r.adPlatform ? d : { ...d, platform: r.adPlatform };
}

/** Every touch in the lead's journey, oldest first. Leads saved before journeys were recorded have first and last only. */
function journeyTouches(r: CampaignRow, last: TouchLike): TouchLike[] {
  if (r.journey?.touches?.length) return r.journey.touches as Touch[];
  return [r.firstTouch, last].filter((t): t is TouchLike => Boolean(t));
}

const ref = (d: Pick<CampaignDetails, "platform" | "key">) => `${d.platform}|${d.key}`;

export type CampaignSummary = Funnel & {
  platform: AdPlatform;
  key: string;
  label: string;
  /** Leads whose first recorded touch was this campaign. */
  firstClick: number;
  /** Leads this campaign reached earlier in their journey, which then enquired through another touch. */
  assisted: number;
};

/**
 * Ad leads by platform and campaign. A lead belongs to the campaign of its last touch (last click), as in the ad
 * platforms' own reports; first click and assisted counts show the campaigns that started or helped a journey.
 */
export function summariseCampaigns(rows: CampaignRow[]) {
  const total = emptyFunnel();
  const ads = emptyFunnel();
  const platforms = Object.fromEntries(AD_PLATFORMS.map((p) => [p, emptyFunnel()])) as Record<AdPlatform, Funnel>;
  const campaigns = new Map<string, CampaignSummary>();
  let assistedLeads = 0;
  let untaggedGoogle = 0;
  let untaggedFacebook = 0;

  const campaign = (d: CampaignDetails) => {
    const k = ref(d);
    if (!campaigns.has(k)) campaigns.set(k, { platform: d.platform!, key: d.key, label: d.label, ...emptyFunnel(), firstClick: 0, assisted: 0 });
    return campaigns.get(k)!;
  };

  for (const r of rows) {
    const channel = r.channel ?? "direct";
    add(total, r, channel);
    const last = leadTouch(r);
    const d = leadCampaign(r);
    if (d.platform) {
      add(ads, r, channel);
      add(platforms[d.platform], r, channel);
      add(campaign(d), r, channel);
      if (d.platform === "google_ads" && d.key === UNTAGGED_CAMPAIGN) untaggedGoogle++;
    } else if (last.fbclid && !last.utm_source) {
      untaggedFacebook++;
    }

    const touches = journeyTouches(r, last);
    // firstTouch is kept even when a long journey dropped its oldest touches.
    const first = campaignDetails(r.firstTouch ?? touches[0]);
    if (first.platform) campaign(first).firstClick++;

    const helped = new Set<string>();
    for (const t of touches) {
      const td = campaignDetails(t);
      if (!td.platform || (d.platform && ref(td) === ref(d)) || helped.has(ref(td))) continue;
      helped.add(ref(td));
      campaign(td).assisted++;
    }
    if (!d.platform && helped.size) assistedLeads++;
  }

  return {
    total,
    ads,
    platforms,
    assistedLeads,
    untaggedGoogle,
    untaggedFacebook,
    campaigns: [...campaigns.values()].sort((a, b) => b.leads - a.leads || b.assisted - a.assisted || a.label.localeCompare(b.label)),
  };
}

export type Breakdown = Funnel & { label: string };

function grouped(rows: { r: CampaignRow; d: CampaignDetails }[], key: (x: { r: CampaignRow; d: CampaignDetails }) => string | null): Breakdown[] {
  const map = new Map<string, Funnel>();
  for (const x of rows) {
    const k = key(x);
    if (!k) continue;
    if (!map.has(k)) map.set(k, emptyFunnel());
    add(map.get(k)!, x.r, x.r.channel ?? "direct");
  }
  return [...map.entries()].map(([label, f]) => ({ label, ...f })).sort((a, b) => b.leads - a.leads || a.label.localeCompare(b.label));
}

/** One campaign's leads (last click) broken down by ad set or ad group, ad, keyword, placement, model and more. */
export function campaignBreakdown(rows: CampaignRow[], platform: AdPlatform, key: string) {
  const mine = rows.map((r) => ({ r, d: leadCampaign(r) })).filter((x) => x.d.platform === platform && x.d.key === key);
  const total = emptyFunnel();
  for (const x of mine) add(total, x.r, x.r.channel ?? "direct");
  return {
    total,
    adGroups: grouped(mine, (x) => x.d.adGroup ?? "(not tagged)"),
    ads: grouped(mine, (x) => x.d.ad ?? "(not tagged)"),
    keywords: grouped(mine, (x) => (x.d.keyword ? `${x.d.keyword}${x.d.matchType ? ` (${x.d.matchType.toLowerCase()})` : ""}` : null)),
    publishers: grouped(mine, (x) => [x.d.publisher, x.d.placement].filter(Boolean).join(" · ") || null),
    devices: grouped(mine, (x) => x.d.device),
    models: grouped(mine, (x) => x.r.vehicleName ?? "(no model chosen)"),
    locations: grouped(mine, (x) => x.r.locationName ?? "(no location chosen)"),
    landingPages: grouped(mine, (x) => landingPath(x.r.landingPage)),
  };
}
