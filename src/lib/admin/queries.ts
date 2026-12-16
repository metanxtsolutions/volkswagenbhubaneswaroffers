import "server-only";
import { and, asc, count, desc, eq, gt, gte, ilike, inArray, isNotNull, isNull, lt, lte, notInArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { LEAD_STATUSES, LEAD_TYPES, NOTIFICATION_STATUSES, leadNotifications, leads, type LeadType } from "@/db/schema";
import { AD_PLATFORMS, UNTAGGED_CAMPAIGN, type AdPlatform } from "@/lib/leads/campaign";
import { LEAD_CHANNELS } from "@/lib/leads/channel";
import { LEGACY_LEAD_CODE } from "@/lib/leads/code-format";
import { AFTER_SALES_TYPES, isLeadSegment, LEAD_SEGMENTS, SEGMENT_TYPES, type LeadSegment } from "@/lib/leads/segment";
import { CLOSED_STATUSES, FOLLOW_UP_FILTERS, istToday, type FollowUpFilter } from "@/lib/leads/status";

export type LeadFilters = {
  /** Sales or after-sales (lib/leads/segment.ts); unset means every lead. */
  segment?: LeadSegment;
  q?: string;
  type?: LeadType;
  status?: string;
  wa?: string;
  from?: string;
  to?: string;
  location?: string;
  source?: string;
  channel?: string;
  platform?: AdPlatform;
  /** Campaign key from lib/leads/campaign.ts: the utm_campaign, "id:<campaign ID>" or "(not tagged)". */
  campaign?: string;
  /** The lead's owner, or "none" for open leads nobody owns. */
  owner?: string;
  /** Open leads by next follow-up date (lib/leads/status.ts). */
  followUp?: FollowUpFilter;
  page?: number;
};

export function parseLeadFilters(sp: Record<string, string | string[] | undefined>): LeadFilters {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : undefined) || undefined;
  const d = (k: string) => {
    const v = one(k);
    return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;
  };
  const segment = one("segment");
  return {
    segment: isLeadSegment(segment) ? segment : undefined,
    q: one("q")?.slice(0, 80),
    type: LEAD_TYPES.find((t) => t === one("type")),
    status: LEAD_STATUSES.find((s) => s === one("status")),
    wa: one("wa") === "none" ? "none" : NOTIFICATION_STATUSES.find((s) => s === one("wa")),
    from: d("from"),
    to: d("to"),
    location: one("location"),
    source: one("source"),
    channel: LEAD_CHANNELS.find((c) => c === one("channel")),
    platform: AD_PLATFORMS.find((p) => p === one("platform")),
    campaign: one("campaign")?.slice(0, 200),
    owner: one("owner")?.slice(0, 80),
    followUp: FOLLOW_UP_FILTERS.find((v) => v === one("followUp")),
    page: Math.max(1, Number(one("page")) || 1),
  };
}

export function leadWhere(f: LeadFilters): SQL | undefined {
  const conds: SQL[] = [];
  if (f.q) {
    const like = `%${f.q.replace(/[%_]/g, "")}%`;
    // An old VWB-YYMM-NNNN ID a customer quotes finds the lead it moved to (scripts/renumber-leads.ts logs the change).
    const oldId = LEGACY_LEAD_CODE.test(f.q.toUpperCase())
      ? sql`${leads.history}::text ilike ${`%Lead ID changed from ${f.q.toUpperCase()} to %`}`
      : undefined;
    conds.push(or(ilike(leads.name, like), ilike(leads.phone, like), ilike(leads.leadCode, like), ilike(leads.email, like), oldId)!);
  }
  if (f.segment) conds.push(inArray(leads.enquiryType, [...SEGMENT_TYPES[f.segment]]));
  if (f.type) conds.push(eq(leads.enquiryType, f.type));
  if (f.status) conds.push(eq(leads.status, f.status as (typeof LEAD_STATUSES)[number]));
  if (f.wa) {
    // WhatsApp filter looks at the customer confirmation; "none" = leads that had none queued.
    const customer = sql`select 1 from ${leadNotifications} where ${leadNotifications.leadId} = ${leads.id} and ${leadNotifications.audience} = 'customer'`;
    conds.push(f.wa === "none" ? sql`not exists (${customer})` : sql`exists (${customer} and ${leadNotifications.status} = ${f.wa})`);
  }
  if (f.location) conds.push(eq(leads.locationSlug, f.location));
  if (f.source) conds.push(f.source === "direct" ? sql`${leads.utmSource} is null` : eq(leads.utmSource, f.source));
  if (f.channel) conds.push(eq(leads.channel, f.channel as (typeof LEAD_CHANNELS)[number]));
  if (f.platform) conds.push(eq(leads.adPlatform, f.platform));
  if (f.campaign) {
    // Same fallbacks as campaignDetails(): the name, else the campaign ID, else untagged.
    const campaignId = sql`coalesce(${leads.utmId}, ${leads.lastTouch}->>'gad_campaignid')`;
    if (f.campaign === UNTAGGED_CAMPAIGN) conds.push(sql`${leads.utmCampaign} is null and ${campaignId} is null`);
    else if (f.campaign.startsWith("id:")) conds.push(sql`${leads.utmCampaign} is null and ${campaignId} = ${f.campaign.slice(3)}`);
    else conds.push(eq(leads.utmCampaign, f.campaign));
  }
  if (f.owner) conds.push(ownerCond(f.owner));
  if (f.followUp) conds.push(followUpCond(f.followUp));
  if (f.from) conds.push(gte(leads.createdAt, new Date(`${f.from}T00:00:00+05:30`)));
  if (f.to) conds.push(lte(leads.createdAt, new Date(`${f.to}T23:59:59.999+05:30`)));
  return conds.length ? and(...conds) : undefined;
}

export const PAGE_SIZE = 50;

const openLead = notInArray(leads.status, [...CLOSED_STATUSES]);

/** "none" = open leads nobody owns; anything else is an owner's name. */
function ownerCond(owner: string): SQL {
  return owner === "none" ? and(isNull(leads.assignedTo), openLead)! : eq(leads.assignedTo, owner);
}

/** Open leads by next follow-up date, as a day in India. */
function followUpCond(v: FollowUpFilter, today = istToday()): SQL {
  const on = {
    due: lte(leads.followUpOn, today),
    today: eq(leads.followUpOn, today),
    overdue: lt(leads.followUpOn, today),
    upcoming: gt(leads.followUpOn, today),
    none: isNull(leads.followUpOn),
  }[v];
  return and(on, openLead)!;
}

/**
 * The work chips above the leads list: leads per status, follow-ups due and open leads without an owner, under the
 * other filters. Status and follow-up filters are left out so every chip shows what clicking it would list.
 */
export async function workCounts(f: LeadFilters) {
  const where = leadWhere({ ...f, status: undefined, followUp: undefined, owner: undefined });
  const mine = f.owner ? ownerCond(f.owner) : sql`true`;
  const rows = await db
    .select({
      status: leads.status,
      n: sql<number>`count(*) filter (where ${mine})::int`,
      due: sql<number>`count(*) filter (where ${mine} and ${followUpCond("due")})::int`,
      unowned: sql<number>`count(*) filter (where ${ownerCond("none")})::int`,
    })
    .from(leads)
    .where(where)
    .groupBy(leads.status);
  const byStatus = Object.fromEntries(rows.map((r) => [r.status, r.n])) as Partial<Record<(typeof LEAD_STATUSES)[number], number>>;
  return {
    byStatus,
    all: rows.reduce((n, r) => n + r.n, 0),
    due: rows.reduce((n, r) => n + r.due, 0),
    unowned: rows.reduce((n, r) => n + r.unowned, 0),
  };
}

/** Owners already given to leads in a segment, for names typed before the team list existed. */
export async function leadOwners(segment: LeadSegment) {
  const rows = await db
    .selectDistinct({ owner: leads.assignedTo })
    .from(leads)
    .where(and(inArray(leads.enquiryType, [...SEGMENT_TYPES[segment]]), isNotNull(leads.assignedTo)))
    .limit(100);
  return rows.map((r) => r.owner!).sort((a, b) => a.localeCompare(b));
}

export async function listLeads(f: LeadFilters) {
  const where = leadWhere(f);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(leads)
      .where(where)
      // A follow-up view lists the oldest date first, as a call list.
      .orderBy(...(f.followUp && f.followUp !== "none" ? [asc(leads.followUpOn), desc(leads.createdAt)] : [desc(leads.createdAt)]))
      .limit(PAGE_SIZE)
      .offset(((f.page ?? 1) - 1) * PAGE_SIZE),
    db.select({ total: count() }).from(leads).where(where),
  ]);
  return { rows, total };
}

/** "sales" or "after_sales" for each lead row, for counting both segments in one query. */
const segmentOf = sql<LeadSegment>`case when ${inArray(leads.enquiryType, [...AFTER_SALES_TYPES])} then 'after_sales' else 'sales' end`;

/** Leads in each segment that match the other filters (enquiry type aside), for the Sales / After-sales tabs. */
export async function segmentCounts(f: LeadFilters): Promise<Record<LeadSegment, number>> {
  const rows = await db
    .select({ segment: segmentOf, n: count() })
    .from(leads)
    .where(leadWhere({ ...f, segment: undefined, type: undefined }))
    .groupBy(sql`1`);
  return Object.fromEntries(LEAD_SEGMENTS.map((s) => [s, rows.find((r) => r.segment === s)?.n ?? 0])) as Record<LeadSegment, number>;
}

/** Customer confirmation status per lead, for the leads list. */
export async function customerWhatsApp(leadIds: string[]) {
  if (!leadIds.length) return new Map<string, string>();
  const rows = await db
    .select({ leadId: leadNotifications.leadId, status: leadNotifications.status })
    .from(leadNotifications)
    .where(and(inArray(leadNotifications.leadId, leadIds), eq(leadNotifications.audience, "customer")));
  return new Map(rows.map((r) => [r.leadId, r.status]));
}

export function leadNotificationsFor(leadId: string) {
  return db.select().from(leadNotifications).where(eq(leadNotifications.leadId, leadId)).orderBy(asc(leadNotifications.createdAt), asc(leadNotifications.audience));
}

export async function whatsappStats() {
  const week = new Date(Date.now() - 7 * 864e5);
  const [row] = await db
    .select({
      total: count(),
      sent: sql<number>`count(*) filter (where ${leadNotifications.status} in ('sent','delivered','read'))::int`,
      delivered: sql<number>`count(*) filter (where ${leadNotifications.status} in ('delivered','read'))::int`,
      read: sql<number>`count(*) filter (where ${leadNotifications.status} = 'read')::int`,
      failed: sql<number>`count(*) filter (where ${leadNotifications.status} = 'failed')::int`,
      waiting: sql<number>`count(*) filter (where ${leadNotifications.status} in ('pending','sending','retry'))::int`,
    })
    .from(leadNotifications)
    .where(gte(leadNotifications.createdAt, week));
  return row;
}

export async function leadSources() {
  const rows = await db
    .selectDistinct({ source: leads.utmSource })
    .from(leads)
    .where(sql`${leads.utmSource} is not null`)
    .limit(50);
  return rows.map((r) => r.source!).sort();
}

/** Campaign names seen on leads in the last year, for the Leads filter. */
export async function leadCampaigns() {
  const rows = await db
    .selectDistinct({ campaign: leads.utmCampaign })
    .from(leads)
    .where(and(sql`${leads.utmCampaign} is not null`, gte(leads.createdAt, new Date(Date.now() - 365 * 864e5))))
    .limit(200);
  return rows.map((r) => r.campaign!).sort();
}

export async function dashboardStats() {
  const now = new Date();
  const startToday = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now) + "T00:00:00+05:30");
  const week = new Date(startToday.getTime() - 6 * 864e5); // today and the six days before, from midnight IST
  const month = new Date(now.getTime() - 30 * 864e5);
  const [segments, byType, bySource, recent] = await Promise.all([
    db
      .select({
        segment: segmentOf,
        total: count(),
        open: sql<number>`count(*) filter (where ${leads.status} = 'new')::int`,
        today: sql<number>`count(*) filter (where ${leads.createdAt} >= ${startToday.toISOString()})::int`,
        week: sql<number>`count(*) filter (where ${leads.createdAt} >= ${week.toISOString()})::int`,
        due: sql<number>`count(*) filter (where ${followUpCond("due")})::int`,
        noOwner: sql<number>`count(*) filter (where ${and(isNull(leads.assignedTo), openLead)})::int`,
        testDrive: sql<number>`count(*) filter (where ${leads.status} = 'test_drive_scheduled')::int`,
        booked: sql<number>`count(*) filter (where ${leads.status} = 'booked')::int`,
        converted: sql<number>`count(*) filter (where ${leads.status} = 'converted')::int`,
        complaint: sql<number>`count(*) filter (where ${leads.status} = 'complaint')::int`,
      })
      .from(leads)
      .groupBy(sql`1`),
    db.select({ key: leads.enquiryType, n: count() }).from(leads).where(gte(leads.createdAt, month)).groupBy(leads.enquiryType).orderBy(desc(count())),
    db
      .select({ key: sql<string>`coalesce(${leads.channel}, 'direct')`, n: count() })
      .from(leads)
      .where(gte(leads.createdAt, month))
      .groupBy(sql`1`)
      .orderBy(desc(count()))
      .limit(8),
    db.select().from(leads).orderBy(desc(leads.createdAt)).limit(8),
  ]);
  const KEYS = ["total", "open", "due", "noOwner", "today", "week", "testDrive", "booked", "converted", "complaint"] as const;
  type Counts = Record<(typeof KEYS)[number], number>;
  const pick = (seg?: LeadSegment) => Object.fromEntries(KEYS.map((k) => [k, segments.filter((r) => !seg || r.segment === seg).reduce((n, r) => n + Number(r[k]), 0)])) as Counts;
  const bySegment = Object.fromEntries(LEAD_SEGMENTS.map((seg) => [seg, pick(seg)])) as Record<LeadSegment, Counts>;
  return { totals: pick(), bySegment, byType, byChannel: bySource, recent, startToday, week };
}

/** Leads in the last `days` days with the fields the Growth report needs. */
export function growthRows(days: number) {
  const since = new Date(Date.now() - days * 864e5);
  return db
    .select({
      channel: leads.channel,
      enquiryType: leads.enquiryType,
      status: leads.status,
      landingPage: leads.landingPage,
      locationName: leads.locationName,
      vehicleName: leads.vehicleName,
      firstTouch: leads.firstTouch,
    })
    .from(leads)
    .where(gte(leads.createdAt, since));
}

/** Leads in the last `days` days with the fields the Campaigns report needs. */
export function campaignRows(days: number) {
  const since = new Date(Date.now() - days * 864e5);
  return db
    .select({
      enquiryType: leads.enquiryType,
      status: leads.status,
      channel: leads.channel,
      adPlatform: leads.adPlatform,
      utmSource: leads.utmSource,
      utmMedium: leads.utmMedium,
      utmCampaign: leads.utmCampaign,
      utmId: leads.utmId,
      utmTerm: leads.utmTerm,
      utmContent: leads.utmContent,
      gclid: leads.gclid,
      fbclid: leads.fbclid,
      referrer: leads.referrer,
      landingPage: leads.landingPage,
      lastTouch: leads.lastTouch,
      firstTouch: leads.firstTouch,
      journey: leads.journey,
      vehicleName: leads.vehicleName,
      locationName: leads.locationName,
    })
    .from(leads)
    .where(gte(leads.createdAt, since));
}

/**
 * Leads that may have reached an outcome since `since`, for the Google Ads conversion file. Reaching one updates the
 * lead, so anything older is left out; the outcome times themselves come from each lead's history.
 */
export function googleConversionLeads(since: Date) {
  return db
    .select({
      id: leads.id,
      leadCode: leads.leadCode,
      gclid: leads.gclid,
      fbclid: leads.fbclid,
      lastTouch: leads.lastTouch,
      firstTouch: leads.firstTouch,
      journey: leads.journey,
      history: leads.history,
      createdAt: leads.createdAt,
    })
    .from(leads)
    .where(gte(leads.updatedAt, since))
    .orderBy(desc(leads.updatedAt))
    .limit(20000);
}
