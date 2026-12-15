/**
 * Lead outcomes reported back to the ad platforms, so Google Ads and Meta can optimise for enquiries that turn into
 * test drives, bookings and sales instead of for form fills. Meta receives each outcome from the server when the lead's
 * status changes in the admin (lib/leads/meta-outcomes.ts); Google Ads gets them as an offline-conversion file to upload
 * (Admin → Campaigns). Each outcome counts every lead that got at least that far, so a lead booked without a recorded
 * test drive still counts as qualified, and every outcome is reported at most once per lead and platform.
 * Pure functions with relative imports only: the database schema imports this file.
 */
import type { Lead, LeadEvent, LeadStatus } from "../../db/schema";
import type { AdPlatform } from "./campaign";

export const CONVERSION_OUTCOMES = ["test_drive_scheduled", "booked", "converted"] as const;
export type ConversionOutcome = (typeof CONVERSION_OUTCOMES)[number];

export const OUTCOME_LABELS: Record<ConversionOutcome, { label: string; reached: string }> = {
  test_drive_scheduled: { label: "Qualified", reached: "Test drive scheduled, booked or converted" },
  booked: { label: "Booked", reached: "Booked or converted" },
  converted: { label: "Converted", reached: "Converted" },
};

/** How an outcome is named on each platform. An empty name means the outcome is not reported there. */
export type OutcomeConversion = { googleName: string; metaEvent: string; value: number | null };
export type OutcomeConversions = Record<ConversionOutcome, OutcomeConversion>;

export const DEFAULT_OUTCOME_CONVERSIONS: OutcomeConversions = {
  test_drive_scheduled: { googleName: "Qualified lead", metaEvent: "QualifiedLead", value: null },
  booked: { googleName: "Lead booked", metaEvent: "LeadBooked", value: null },
  converted: { googleName: "Lead converted", metaEvent: "LeadConverted", value: null },
};

/** Saved on the lead's history entry when outcomes are reported. */
export type ConversionReport = {
  platform: AdPlatform;
  outcomes: ConversionOutcome[];
  /** sent: Meta accepted the events. test: sent to Meta's Test events only. failed: not sent. downloaded: put in a Google Ads upload file. */
  result: "sent" | "test" | "failed" | "downloaded";
};

const RANK: Record<ConversionOutcome, number> = { test_drive_scheduled: 1, booked: 2, converted: 3 };
/** Statuses that reach an outcome without being one: a test drive done was scheduled first. */
const STATUS_RANK: Partial<Record<LeadStatus, number>> = { ...RANK, test_drive_done: RANK.test_drive_scheduled };

/** Outcomes a lead with this status has reached: booked also counts as qualified, converted as both. */
export function outcomesReached(status: LeadStatus | string): ConversionOutcome[] {
  const rank = STATUS_RANK[status as LeadStatus] ?? 0;
  return CONVERSION_OUTCOMES.filter((o) => RANK[o] <= rank);
}

/** "Status: new → booked", as written by the admin before history entries carried the status itself. */
const STATUS_ACTION = /^Status: (\w+) → (\w+)$/;

/** When the lead first reached each outcome, from the status changes in its history. */
export function outcomeTimes(history: LeadEvent[]): Partial<Record<ConversionOutcome, Date>> {
  const changes = history
    .map((e) => ({ at: new Date(e.at), to: e.status ?? STATUS_ACTION.exec(e.action)?.[2] }))
    .filter((c): c is { at: Date; to: string } => Boolean(c.to) && !Number.isNaN(c.at.getTime()))
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  const times: Partial<Record<ConversionOutcome, Date>> = {};
  for (const c of changes) for (const o of outcomesReached(c.to)) times[o] ??= c.at;
  return times;
}

/** Outcomes already reported to a platform: accepted by Meta, or put in a Google Ads upload file. */
export function reportedOutcomes(history: LeadEvent[], platform: AdPlatform): Set<ConversionOutcome> {
  const done = new Set<ConversionOutcome>();
  for (const e of history) {
    const c = e.conversion;
    if (c?.platform === platform && (c.result === "sent" || c.result === "downloaded")) c.outcomes.forEach((o) => done.add(o));
  }
  return done;
}

/** Outcomes to report when a lead is set to `status`: the ones it has reached that the platform hasn't had yet. */
export function outcomesToReport(history: LeadEvent[], status: LeadStatus, platform: AdPlatform): ConversionOutcome[] {
  const done = reportedOutcomes(history, platform);
  return outcomesReached(status).filter((o) => !done.has(o));
}

/**
 * Whether saving the lead now should report to the platform: its status just changed, or an earlier attempt failed or
 * went to Meta's test events (so a note added later tries again), and something is left to report.
 */
export function shouldReport(history: LeadEvent[], status: LeadStatus, statusChanged: boolean, platform: AdPlatform) {
  const retry = history.some((e) => e.conversion?.platform === platform && (e.conversion.result === "failed" || e.conversion.result === "test"));
  return (statusChanged || retry) && outcomesToReport(history, status, platform).length > 0;
}

/* ------------------------------ Ad clicks ------------------------------ */

type ClickSource = Pick<Lead, "gclid" | "fbclid" | "lastTouch" | "firstTouch" | "journey" | "createdAt">;

/** The lead's touches, newest first: the last touch (with its indexed columns), the journey, then the first touch. */
function touchesNewestFirst(l: Partial<ClickSource>): Record<string, string | undefined>[] {
  const last = { ...(l.lastTouch ?? {}), ...(l.gclid ? { gclid: l.gclid } : {}), ...(l.fbclid ? { fbclid: l.fbclid } : {}) };
  return [last, ...[...(l.journey?.touches ?? [])].reverse(), ...(l.firstTouch ? [l.firstTouch] : [])];
}

const CLICK_ID = /^[\w.-]{8,400}$/;
const when = (v: string | undefined) => {
  const d = v ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};

export type GoogleClick = { kind: "gclid" | "wbraid" | "gbraid"; id: string; at: Date | null };

/**
 * The Google Ads click to credit a lead's outcomes to: the newest touch with a Google click ID, as Google's own
 * conversion tag would (it keeps the last ad click for 90 days). Google prefers gclid, then wbraid, then gbraid.
 */
export function googleClick(l: Partial<ClickSource>): GoogleClick | null {
  for (const t of touchesNewestFirst(l)) {
    for (const kind of ["gclid", "wbraid", "gbraid"] as const) {
      const id = t[kind]?.trim();
      if (id && CLICK_ID.test(id)) return { kind, id, at: when(t.at) };
    }
  }
  return null;
}

/** The newest Facebook or Instagram click ID on the lead's touches. fbclid alone can also come from an unpaid post. */
export function metaClick(l: Partial<ClickSource>): { fbclid: string; at: Date | null } | null {
  for (const t of touchesNewestFirst(l)) {
    const id = t.fbclid?.trim();
    if (id && CLICK_ID.test(id)) return { fbclid: id, at: when(t.at) };
  }
  return null;
}

/**
 * Website leads whose outcomes go to Meta: the last ad clicked was a Meta ad, or the visitor arrived from a Meta click.
 * Instant-form leads (metaLeadId) never visited the website, and Meta takes their outcomes only in its CRM
 * "conversion leads" format, so they are left out rather than sent as website events.
 */
export function isMetaLead(l: Partial<ClickSource> & Pick<Lead, "adPlatform"> & Partial<Pick<Lead, "metaLeadId">>) {
  if (l.metaLeadId) return false;
  return l.adPlatform === "meta_ads" || metaClick(l) !== null;
}

/* ------------------------- Google Ads upload file ------------------------- */

export type GoogleConversionLead = ClickSource & Pick<Lead, "id" | "leadCode" | "history">;
export type GoogleConversionRow = { leadId: string; leadCode: string; outcome: ConversionOutcome; click: GoogleClick; name: string; time: Date; value: number | null };

/** Google drops imported conversions more than 90 days after the click (the longest click-through window). */
const CLICK_WINDOW_MS = 90 * 864e5;

/**
 * Rows for Google's offline conversion import: each outcome reached between `from` and `to` by a lead from a Google
 * Ads click, at the time it was first reached. Google's file upload takes only gclid, so outcomes whose click has only
 * a gbraid or wbraid (iPhone traffic) are counted in `braidOnly` instead.
 */
export function googleConversionRows(
  leads: GoogleConversionLead[],
  names: OutcomeConversions,
  { from, to, onlyNew }: { from: Date; to: Date; onlyNew: boolean },
) {
  const rows: GoogleConversionRow[] = [];
  let braidOnly = 0;
  let expired = 0;
  for (const l of leads) {
    const times = outcomeTimes(l.history);
    const done = onlyNew ? reportedOutcomes(l.history, "google_ads") : new Set<ConversionOutcome>();
    const due = CONVERSION_OUTCOMES.filter((o) => {
      const t = times[o];
      return t && t >= from && t < to && names[o].googleName && !done.has(o);
    });
    if (!due.length) continue;
    const click = googleClick(l);
    if (!click) continue;
    if (click.kind !== "gclid") {
      braidOnly += due.length;
      continue;
    }
    for (const o of due) {
      const time = times[o]!;
      if (time.getTime() - (click.at ?? l.createdAt).getTime() > CLICK_WINDOW_MS) {
        expired++;
        continue;
      }
      rows.push({ leadId: l.id, leadCode: l.leadCode, outcome: o, click, name: names[o].googleName, time, value: names[o].value });
    }
  }
  rows.sort((a, b) => a.time.getTime() - b.time.getTime() || a.leadCode.localeCompare(b.leadCode));
  return { rows, braidOnly, expired };
}

export const GOOGLE_TIME_ZONE = "Asia/Kolkata";
/** Periods offered for the download, in days. */
export const GOOGLE_CONVERSION_PERIODS = [7, 30, 90];

/** "2026-11-12 14:05:09+0530": Google's yyyy-MM-dd HH:mm:ss+z format, in India time (which has no daylight saving). */
export function googleConversionTime(d: Date) {
  return `${new Date(d.getTime() + 330 * 60_000).toISOString().slice(0, 19).replace("T", " ")}+0530`;
}

const csvCell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** Google Ads offline conversion import file ("Conversions from clicks"), with the time zone in the Parameters row. */
export function googleConversionsCsv(rows: GoogleConversionRow[]) {
  const lines = [
    `Parameters:TimeZone=${GOOGLE_TIME_ZONE}`,
    "Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency",
    ...rows.map((r) => [r.click.id, r.name, googleConversionTime(r.time), r.value == null ? "" : String(r.value), r.value == null ? "" : "INR"].map(csvCell).join(",")),
  ];
  return `${lines.join("\r\n")}\r\n`;
}

/* ------------------------------- Settings ------------------------------- */

/** Meta custom event names: letters, digits and underscores, up to 40 characters. */
const META_EVENT = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;
/** Sent for the enquiry itself; reusing them would count outcomes as extra enquiries. */
const META_RESERVED = new Set(["Lead", "Schedule", "PageView"]);

/** Reads the outcome names and values from Admin → Settings. `get` returns a form field's trimmed value. */
export function parseOutcomeConversions(get: (key: string) => string): { value: OutcomeConversions } | { error: string } {
  const value = {} as OutcomeConversions;
  for (const o of CONVERSION_OUTCOMES) {
    const label = OUTCOME_LABELS[o].label;
    const googleName = get(`outcome.${o}.google`).replace(/\s+/g, " ").trim();
    const metaEvent = get(`outcome.${o}.meta`).trim();
    const rawValue = get(`outcome.${o}.value`).replace(/[,\s₹]/g, "");
    if (googleName.length > 100 || /^[=+\-@]/.test(googleName)) return { error: `${label}: the Google Ads conversion name should be under 100 characters and not start with =, +, - or @.` };
    if (metaEvent && !META_EVENT.test(metaEvent)) return { error: `${label}: Meta event names use letters, digits and underscores (up to 40, starting with a letter), e.g. QualifiedLead.` };
    if (META_RESERVED.has(metaEvent)) return { error: `${label}: "${metaEvent}" is already sent for every enquiry. Use a name of its own, e.g. ${DEFAULT_OUTCOME_CONVERSIONS[o].metaEvent}.` };
    const amount = rawValue ? Number(rawValue) : null;
    if (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount > 1e9)) return { error: `${label}: the value should be an amount in rupees, or empty.` };
    if (metaEvent === "Purchase" && amount === null) return { error: `${label}: Meta needs a value for Purchase events. Add one, or use a custom event name.` };
    value[o] = { googleName, metaEvent, value: amount === null ? null : Math.round(amount * 100) / 100 };
  }
  for (const key of ["googleName", "metaEvent"] as const) {
    const used = CONVERSION_OUTCOMES.map((o) => value[o][key].toLowerCase()).filter(Boolean);
    if (new Set(used).size !== used.length) return { error: `Give each outcome its own ${key === "googleName" ? "Google Ads conversion name" : "Meta event name"}, or the platforms would count one booking twice.` };
  }
  return { value };
}
