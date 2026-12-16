import "server-only";
import { and, asc, desc, eq, gt, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { ivrCalls, leadNotifications, leads, type IvrCall, type IvrLine, type Lead, type LeadEvent, type CallStatus, type CallSource } from "@/db/schema";
import { getFormOptions, getIvrSettings, getLocations, getWhatsAppSettings } from "@/lib/data/public";
import { nextLeadCode } from "@/lib/leads/codes";
import { SEGMENT_TYPES } from "@/lib/leads/segment";
import { displayMobile, missedCallMessage, toWhatsAppNumber } from "@/lib/whatsapp/templates";
import { dispatchDue, dispatchLeadNotifications } from "@/lib/whatsapp/outbox";
import { formatSeconds, recordingUrl, syntheticCallId, type ParsedCall } from "./parse";
import { ivrApiUrl } from "./omni";

/*
 * Saving IVR calls. A call can reach the site twice: live from the IVR flow's webhook (often before it ends, so with
 * no final status) and later from the call report sync. Report rows are matched by the provider's call ID (or, when the
 * report gives none, a stable ID from the call time and caller); a webhook row without an ID is matched to the
 * report row for the same caller within a few minutes. Each caller's calls are saved one at a time (advisory lock),
 * so the webhook and a sync running together can't both insert the same call.
 *
 * A call seen for the first time is filed under the caller's lead: the latest lead for that mobile on the same side
 * (sales or after-sales) from the last 30 days, or, with "Create leads from calls" on, a new lead. A call that ends
 * unanswered sends the team a missed-call WhatsApp alert, once.
 */

const MATCH_WINDOW_MS = 5 * 60_000; // a webhook row and a report row this close are the same call
const LEAD_LOOKBACK_DAYS = 30; // a call joins a lead this recent instead of creating one
const CREATE_LEAD_WINDOW_MS = 7 * 86_400_000; // older calls (the first sync's backfill) are kept but create no leads
const ALERT_WINDOW_MS = 12 * 3_600_000; // a missed-call alert later than this is no use to anyone
const RETRY_WINDOW_MS = 30 * 60_000; // a caller's tries this close together are one attempt to reach the team

const FINAL: readonly CallStatus[] = ["answered", "missed", "busy", "failed"];
const isFinal = (s: CallStatus | null | undefined) => Boolean(s && FINAL.includes(s));
const unanswered = (s: CallStatus | null | undefined) => s === "missed" || s === "busy";

export const LINE_SEGMENT = { sales: "sales", service: "after_sales" } as const;

/** `finished`: a call already saved without a final status (seen live) now has one. */
export type SaveResult = { call: IvrCall; isNew: boolean; becameUnanswered: boolean; finished: boolean };

/** The showroom or workshop for a menu key, from Admin → Settings → IVR. */
async function menuLocation(line: IvrLine, key: string | null) {
  if (!key) return { locationSlug: null, locationName: null };
  const settings = await getIvrSettings();
  const slug = settings[line].menu[key];
  if (!slug) return { locationSlug: null, locationName: null };
  const loc = (await getFormOptions()).locations.find((l) => l.slug === slug);
  return { locationSlug: slug, locationName: loc?.name ?? null };
}

/** Saves one call from the report or the webhook. `receivedAt` stands in for a webhook that sends no call time. */
export async function saveCall(line: IvrLine, parsed: ParsedCall, source: Exclude<CallSource, "click_to_call">, raw: unknown, receivedAt = new Date()): Promise<SaveResult> {
  const startedAt = parsed.startedAt ?? receivedAt;
  const fromReport = source === "report";
  const providerCallId = parsed.providerCallId ?? (fromReport ? syntheticCallId({ startedAt, callerPhone: parsed.callerPhone }) : null);
  const location = await menuLocation(line, parsed.menuKey);
  const status: CallStatus = parsed.status ?? (fromReport ? "missed" : "in_progress");
  const values = {
    ivrNumber: parsed.ivrNumber,
    menuKey: parsed.menuKey,
    ...location,
    agentPhone: parsed.agentPhone,
    providerStatus: parsed.providerStatus,
    durationSec: parsed.durationSec,
    talkSec: parsed.talkSec,
    recordingUrl: recordingUrl(parsed.recording, ivrApiUrl()),
  };

  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`ivr:${line}:${parsed.callerPhone}`}))`);

    let existing: IvrCall | undefined;
    if (providerCallId) {
      [existing] = await tx.select().from(ivrCalls).where(and(eq(ivrCalls.line, line), eq(ivrCalls.providerCallId, providerCallId))).limit(1);
    }
    if (!existing) {
      const near = and(
        eq(ivrCalls.line, line),
        eq(ivrCalls.direction, "inbound"),
        eq(ivrCalls.callerPhone, parsed.callerPhone),
        gte(ivrCalls.startedAt, new Date(startedAt.getTime() - MATCH_WINDOW_MS)),
        lte(ivrCalls.startedAt, new Date(startedAt.getTime() + MATCH_WINDOW_MS)),
      );
      // A report row takes over the webhook's row for the call; a webhook row joins whatever is there.
      [existing] = await tx
        .select()
        .from(ivrCalls)
        .where(fromReport ? and(near, eq(ivrCalls.source, "webhook"), isNull(ivrCalls.providerCallId)) : near)
        .orderBy(desc(ivrCalls.startedAt))
        .limit(1);
    }

    if (!existing) {
      const [call] = await tx
        .insert(ivrCalls)
        .values({ line, direction: "inbound", providerCallId, startedAt, callerPhone: parsed.callerPhone, ...values, status, source, raw: raw as object })
        .returning();
      return { call, isNew: true, becameUnanswered: unanswered(call.status), finished: false };
    }

    // The report is the record of a finished call: it overwrites. A webhook only fills in what is missing, and never
    // turns a finished call back into "in progress".
    const update = fromReport
      ? { ...values, status, startedAt, providerCallId, source, raw: raw as object }
      : {
          ivrNumber: existing.ivrNumber ?? values.ivrNumber,
          menuKey: existing.menuKey ?? values.menuKey,
          locationSlug: existing.locationSlug ?? values.locationSlug,
          locationName: existing.locationName ?? values.locationName,
          agentPhone: existing.agentPhone ?? values.agentPhone,
          providerStatus: parsed.providerStatus ?? existing.providerStatus,
          durationSec: existing.durationSec ?? values.durationSec,
          talkSec: existing.talkSec ?? values.talkSec,
          recordingUrl: existing.recordingUrl ?? values.recordingUrl,
          providerCallId: existing.providerCallId ?? parsed.providerCallId,
          status: isFinal(existing.status) && !parsed.status ? existing.status : parsed.status ?? existing.status,
        };
    const [call] = await tx
      .update(ivrCalls)
      .set({ ...update, updatedAt: new Date() })
      .where(eq(ivrCalls.id, existing.id))
      .returning();
    return { call, isNew: false, becameUnanswered: unanswered(call.status) && !unanswered(existing.status), finished: !isFinal(existing.status) && isFinal(call.status) };
  });
}

const LINE_WORD: Record<IvrLine, string> = { sales: "sales", service: "service" };

/** "Called the sales line · pressed 1 (Volkswagen Showroom, Pahal) · answered by +91 98000 00099 · talked 1m 09s". */
export function callSummary(c: Pick<IvrCall, "line" | "status" | "menuKey" | "locationName" | "agentPhone" | "talkSec">) {
  const menuOnly = c.status === "missed" && !c.menuKey && !c.agentPhone;
  const status = c.status === "answered" ? "answered" : c.status === "in_progress" ? "in progress" : c.status === "busy" ? "busy, not answered" : c.status === "failed" ? "failed" : menuOnly ? "hung up in the menu" : "not answered";
  return [
    `Called the ${LINE_WORD[c.line]} line (${status})`,
    c.menuKey && `pressed ${c.menuKey}${c.locationName ? ` (${c.locationName})` : ""}`,
    c.agentPhone && `${c.status === "answered" ? "answered by" : "rang"} ${displayMobile(c.agentPhone)}`,
    c.status === "answered" && c.talkSec ? `talked ${formatSeconds(c.talkSec)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

const appendHistory = (event: LeadEvent) => sql`${leads.history} || ${JSON.stringify([event])}::jsonb`;

/**
 * Adds an event in time order rather than at the end: a call filed days later (a backfill from an earlier date) then
 * sits at the call's own time in the lead's activity. Ties keep their order.
 */
const insertHistory = (event: LeadEvent) =>
  sql`(select coalesce(jsonb_agg(h.e order by h.e->>'at', h.n), '[]'::jsonb) from jsonb_array_elements(${leads.history} || ${JSON.stringify([event])}::jsonb) with ordinality as h(e, n))`;

/**
 * Files a new inbound call under the caller's lead, creating one when allowed. Returns the lead, or null when the
 * call is kept without one (no recent lead and too old to create one, or lead creation is off).
 *
 * `backfill` is for calls filed long after they happened (Admin → Settings → IVR connection → Create leads for older
 * calls): a call of any age may create a lead, and a lead the caller made in the 30 days *after* the call counts as
 * theirs too, so an old call joins the lead a later call already made instead of duplicating it.
 */
export async function fileCallUnderLead(call: IvrCall, { backfill = false }: { backfill?: boolean } = {}): Promise<{ lead: Lead; created: boolean } | null> {
  const segment = LINE_SEGMENT[call.line];
  const window = LEAD_LOOKBACK_DAYS * 86_400_000;
  const sameCaller = and(eq(leads.phone, call.callerPhone), inArray(leads.enquiryType, [...SEGMENT_TYPES[segment]]));
  const upTo = new Date(call.startedAt.getTime() + MATCH_WINDOW_MS);
  let [existing] = await db
    .select()
    .from(leads)
    .where(and(sameCaller, gte(leads.createdAt, new Date(call.startedAt.getTime() - window)), lte(leads.createdAt, upTo)))
    .orderBy(desc(leads.createdAt))
    .limit(1);
  if (!existing && backfill) {
    [existing] = await db
      .select()
      .from(leads)
      .where(and(sameCaller, gt(leads.createdAt, upTo), lte(leads.createdAt, new Date(call.startedAt.getTime() + window))))
      .orderBy(asc(leads.createdAt))
      .limit(1);
  }

  // Dated at the call, not at filing: the same for a live call, and right for one filed by a later backfill.
  const at = call.startedAt.toISOString();
  const event: LeadEvent = { at, by: "ivr", action: callSummary(call) };
  if (existing) {
    await db.transaction(async (tx) => {
      await tx.update(ivrCalls).set({ leadId: existing.id }).where(eq(ivrCalls.id, call.id));
      // A lead from a call that ended in the menu has no location: the caller's next call (with a key) gives it one.
      const location = !existing.locationSlug && call.locationSlug ? { locationSlug: call.locationSlug, locationName: call.locationName } : {};
      await tx.update(leads).set({ ...location, history: insertHistory(event), updatedAt: new Date() }).where(eq(leads.id, existing.id));
    });
    return { lead: existing, created: false };
  }

  const settings = await getIvrSettings();
  if (!settings.createLeads || (!backfill && Date.now() - call.startedAt.getTime() > CREATE_LEAD_WINDOW_MS)) return null;

  const enquiryType = call.line === "service" ? "service" : "callback";
  // Numbered in the month of the call, like every lead dated then: an October call gets a VWB-…-2610- ID.
  const leadCode = await nextLeadCode(enquiryType, call.startedAt);
  const lead = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(leads)
      .values({
        leadCode,
        enquiryType,
        name: "IVR caller",
        phone: call.callerPhone,
        locationSlug: call.locationSlug,
        locationName: call.locationName,
        message: `${callSummary(call)}. Created from a phone call: ask the caller's name and what they need.`,
        formId: `ivr:${call.line}`,
        sourcePage: call.ivrNumber ? `IVR ${call.ivrNumber}` : "IVR",
        channel: "phone_call",
        history: [{ at, by: "ivr", action: `Lead created from a call to the ${LINE_WORD[call.line]} IVR` }, event],
        createdAt: call.startedAt,
      })
      .returning();
    await tx.update(ivrCalls).set({ leadId: row.id }).where(eq(ivrCalls.id, call.id));
    return row;
  });
  return { lead, created: true };
}

/** Queues and sends the team's missed-call WhatsApp alert for one call, at most once per call and recipient. */
export async function alertMissedCall(call: IvrCall, lead: Pick<Lead, "id" | "leadCode">) {
  if (Date.now() - call.startedAt.getTime() > ALERT_WINDOW_MS) return 0;
  // Callers often try again within minutes (hung up in the menu, then pressed a key): only their last try alerts,
  // and not at all if it was answered.
  const [later] = await db
    .select({ id: ivrCalls.id })
    .from(ivrCalls)
    .where(
      and(
        eq(ivrCalls.line, call.line),
        eq(ivrCalls.direction, "inbound"),
        eq(ivrCalls.callerPhone, call.callerPhone),
        gt(ivrCalls.startedAt, call.startedAt),
        lte(ivrCalls.startedAt, new Date(call.startedAt.getTime() + RETRY_WINDOW_MS)),
      ),
    )
    .limit(1);
  if (later) return 0;
  const wa = await getWhatsAppSettings();
  if (!wa.enabled || !wa.missedCallAlerts) return 0;
  const audience = call.line === "service" && wa.serviceRecipients.length ? "service" : "sales";
  const numbers = audience === "service" ? wa.serviceRecipients : wa.salesRecipients;
  const message = missedCallMessage({ ...call, line: call.line }, lead);
  const recipients = new Set(numbers.map(toWhatsAppNumber).filter((n): n is string => Boolean(n)));
  const rows: (typeof leadNotifications.$inferInsert)[] = [...recipients].map((recipient) => ({ leadId: lead.id, ivrCallId: call.id, audience, recipient, ...message }));
  if (wa.alertLocationNumbers && call.locationSlug) {
    const local = (await getLocations()).find((l) => l.slug === call.locationSlug)?.whatsapp;
    const to = local ? toWhatsAppNumber(local) : null;
    if (to && !recipients.has(to)) rows.push({ leadId: lead.id, ivrCallId: call.id, audience: "location", recipient: to, ...message });
  }
  if (!rows.length) return 0;
  const queued = await db.insert(leadNotifications).values(rows).onConflictDoNothing().returning({ id: leadNotifications.id });
  if (queued.length) {
    await dispatchLeadNotifications(lead.id)
      .then(() => dispatchDue(10))
      .catch((e) => console.error("[ivr] missed-call alert dispatch failed", lead.leadCode, e));
  }
  return queued.length;
}

export type ProcessedCall = { call: IvrCall; leadCode: string | null; createdLead: boolean; alerts: number };

/**
 * After saving: files a new call under a lead, notes the outcome on the lead when a call first seen live has
 * finished, and alerts the team about a call that ended unanswered.
 */
export async function processSavedCall(r: SaveResult): Promise<ProcessedCall> {
  const filed = r.isNew ? await fileCallUnderLead(r.call) : null;
  const leadId = filed?.lead.id ?? r.call.leadId;
  let leadCode = filed?.lead.leadCode ?? null;
  if (leadId && !leadCode) {
    const [l] = await db.select({ leadCode: leads.leadCode }).from(leads).where(eq(leads.id, leadId)).limit(1);
    leadCode = l?.leadCode ?? null;
  }
  if (!r.isNew && r.finished && leadId) {
    const event: LeadEvent = { at: new Date().toISOString(), by: "ivr", action: callSummary(r.call) };
    await db.update(leads).set({ history: appendHistory(event), updatedAt: new Date() }).where(eq(leads.id, leadId));
  }
  const alerts = r.becameUnanswered && leadId && leadCode ? await alertMissedCall({ ...r.call, leadId }, { id: leadId, leadCode }) : 0;
  return { call: { ...r.call, leadId }, leadCode, createdLead: Boolean(filed?.created), alerts };
}
