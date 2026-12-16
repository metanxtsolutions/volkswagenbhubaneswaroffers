import "server-only";
import { and, asc, eq, isNull, lt } from "drizzle-orm";
import { db } from "@/db";
import { IVR_LINES, ivrCalls, ivrEvents, ivrSyncState, type IvrLine } from "@/db/schema";
import { fetchCallReportRange, ivrConfigured, IVR_LINE_LABELS } from "./omni";
import { parseIvrRecord } from "./parse";
import { daysAgo, syncStart } from "./range";
import { fileCallUnderLead, processSavedCall, saveCall, type SaveResult } from "./store";

/*
 * Pulls the IVR provider's call report into ivr_calls. Runs from the daily cron, from Admin → Calls → Sync now, and in
 * the background when someone opens the Calls or Leads pages (at most every few minutes per line), so the admin is
 * current without a frequent cron, which Vercel's Hobby plan doesn't allow. /api/cron/ivr can also be called by an
 * outside scheduler for near-live calls when the IVR webhook isn't set up.
 */

const DAY_MS = 86_400_000;
const AUTO_SYNC_EVERY_MS = 3 * 60_000;

export type LineSync = {
  line: IvrLine;
  ok: boolean;
  rows: number;
  saved: number;
  newCalls: number;
  newLeads: string[];
  /** New calls filed under a lead the caller already had. */
  joined: number;
  alerts: number;
  skipped: number;
  error?: string;
};

/**
 * Fetches one line's calls from `from` to today (India-time dates, inclusive) and saves them. Never throws. Calls
 * older than a week are kept and filed under a lead the caller already had, but create no new leads (see store.ts).
 */
export async function syncLine(line: IvrLine, from: Date): Promise<LineSync> {
  const result: LineSync = { line, ok: false, rows: 0, saved: 0, newCalls: 0, newLeads: [], joined: 0, alerts: 0, skipped: 0 };
  if (!ivrConfigured(line)) return { ...result, error: `${IVR_LINE_LABELS[line]} IVR is not connected` };
  const now = new Date();
  const report = await fetchCallReportRange(line, from, now);
  await db
    .insert(ivrSyncState)
    .values({ line, lastRunAt: now, lastOkAt: report.ok ? now : null, lastError: report.ok ? null : report.error })
    .onConflictDoUpdate({
      target: ivrSyncState.line,
      set: { lastRunAt: now, lastError: report.ok ? null : report.error, ...(report.ok ? { lastOkAt: now } : {}) },
    });
  if (!report.ok) return { ...result, error: report.error };

  result.rows = report.rows.length;
  // Oldest first, so a caller's first call creates the lead and later ones join it.
  const parsed = report.rows
    .map((raw) => ({ raw, call: parseIvrRecord(raw) }))
    .sort((a, b) => (a.call?.startedAt?.getTime() ?? 0) - (b.call?.startedAt?.getTime() ?? 0));
  // Save every call first, then file and alert in time order: a caller's missed try that a later try in the same
  // report supersedes then sends no alert (see alertMissedCall).
  const saved: SaveResult[] = [];
  for (const { raw, call } of parsed) {
    if (!call || !call.startedAt) {
      result.skipped++;
      continue;
    }
    try {
      saved.push(await saveCall(line, call, "report", raw));
      result.saved++;
    } catch (e) {
      result.error = `A call from ${call.callerPhone} could not be saved: ${e instanceof Error ? e.message : "unknown error"}`;
    }
  }
  for (const s of saved) {
    try {
      const done = await processSavedCall(s);
      if (s.isNew) result.newCalls++;
      if (done.createdLead && done.leadCode) result.newLeads.push(done.leadCode);
      else if (s.isNew && done.call.leadId) result.joined++;
      result.alerts += done.alerts;
    } catch (e) {
      result.error = `The call from ${s.call.callerPhone} was saved but not filed under a lead: ${e instanceof Error ? e.message : "unknown error"}`;
    }
  }
  result.ok = !result.error;
  return result;
}

/**
 * Syncs every connected line: the last `days` days (1–31), or every day since `from` (yyyy-MM-dd, India time, up to
 * a year back) for a backfill.
 */
export async function syncIvrCalls({ days = 1, from }: { days?: number; from?: string } = {}) {
  const lines = IVR_LINES.filter(ivrConfigured);
  const start = from ? syncStart(from) : daysAgo(Math.min(Math.max(Math.round(days) || 1, 1), 31));
  return Promise.all(lines.map((line) => syncLine(line, start)));
}

/**
 * Background sync for admin page views: claims each line that hasn't synced in the last few minutes (so ten open tabs
 * still fetch once) and syncs today and yesterday. Call it from `after()`. Never throws.
 */
export async function autoSyncIvr() {
  const due = new Date(Date.now() - AUTO_SYNC_EVERY_MS);
  for (const line of IVR_LINES.filter(ivrConfigured)) {
    try {
      // Claim the run: insert the line's first row, or move last_run_at forward only if it is due.
      const [claimed] = await db
        .insert(ivrSyncState)
        .values({ line, lastRunAt: new Date() })
        .onConflictDoUpdate({ target: ivrSyncState.line, set: { lastRunAt: new Date() }, setWhere: lt(ivrSyncState.lastRunAt, due) })
        .returning({ line: ivrSyncState.line });
      if (claimed) await syncLine(line, daysAgo(2));
    } catch (e) {
      console.error("[ivr] background sync failed", line, e);
    }
  }
}

export type LeadBackfill = { line: IvrLine; calls: number; created: string[]; joined: number; kept: number; error?: string };

/**
 * Files every inbound call that still has no lead, oldest first, as if it had been seen when it happened: a caller's
 * first call creates a lead dated at that call (numbered in its month), their later calls within 30 days join it, and
 * a call shortly before a lead the caller made later joins that lead. Sends no alerts or notifications. Calls stay
 * without a lead only when "Create leads from calls" is off. Safe to run again: filed calls are skipped.
 */
export async function fileCallsWithoutLead(): Promise<LeadBackfill[]> {
  const calls = await db
    .select()
    .from(ivrCalls)
    .where(and(eq(ivrCalls.direction, "inbound"), isNull(ivrCalls.leadId)))
    .orderBy(asc(ivrCalls.startedAt))
    .limit(5000);
  const out = new Map<IvrLine, LeadBackfill>(IVR_LINES.map((line) => [line, { line, calls: 0, created: [], joined: 0, kept: 0 }]));
  for (const call of calls) {
    const r = out.get(call.line)!;
    r.calls++;
    try {
      const filed = await fileCallUnderLead(call, { backfill: true });
      if (!filed) r.kept++;
      else if (filed.created) r.created.push(filed.lead.leadCode);
      else r.joined++;
    } catch (e) {
      r.error = `A call from ${call.callerPhone} could not be filed: ${e instanceof Error ? e.message : "unknown error"}`;
    }
  }
  return [...out.values()].filter((r) => r.calls);
}

export async function syncStatus() {
  return db.select().from(ivrSyncState);
}

/** Trims the IVR webhook log. */
export async function pruneIvrEvents(days = 90) {
  const rows = await db
    .delete(ivrEvents)
    .where(lt(ivrEvents.receivedAt, new Date(Date.now() - days * DAY_MS)))
    .returning({ id: ivrEvents.id });
  return rows.length;
}
