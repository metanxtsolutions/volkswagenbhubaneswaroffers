"use server";

import { eq, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { db } from "@/db";
import { IVR_LINES, ivrCalls, leads, settings, users, type IvrLine, type LeadEvent } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import { bool, fail, ok, str, type ActionState } from "@/lib/admin/form";
import { getFormOptions, getIvrSettings } from "@/lib/data/public";
import { normaliseIndianMobile } from "@/lib/format";
import { fetchBalance, fetchCallReport, ivrConfigured, ivrKeyVar, IVR_LINE_LABELS, placeClickToCall } from "@/lib/ivr/omni";
import { parseIvrRecord } from "@/lib/ivr/parse";
import { fileCallsWithoutLead, syncIvrCalls, type LineSync } from "@/lib/ivr/sync";
import { leadSegment } from "@/lib/leads/segment";
import type { IvrLineSettings, IvrSettings } from "@/lib/settings-types";
import { displayMobile } from "@/lib/whatsapp/templates";

/* Admin → Settings → IVR calls, Admin → Calls → Sync now, and the lead page's click-to-call. */

export type IvrCheck = { label: string; ok: boolean; detail: string };

/** Hides a value that looks like a key, keeps everything else (field names and a sample are what mapping needs). */
const sample = (raw: Record<string, unknown>) =>
  Object.entries(raw)
    .slice(0, 24)
    .map(([k, v]) => `${k}: ${typeof v === "string" && /^[A-Za-z0-9_\-.]{40,}$/.test(v) ? "[hidden]" : JSON.stringify(v)?.slice(0, 60)}`)
    .join(", ");

/** Read-only checks for each IVR line: key, wallet, the call report and how its first row reads. Saves nothing. */
export async function checkIvrConnection(): Promise<IvrCheck[]> {
  await requireAdmin("admin");
  const checks: IvrCheck[] = [];
  const cfg = await getIvrSettings();
  for (const line of IVR_LINES) {
    const label = IVR_LINE_LABELS[line];
    if (!ivrConfigured(line)) {
      checks.push({ label: `${label} IVR`, ok: false, detail: `Not set up yet. Add IVR_API_URL and ${ivrKeyVar(line)} (the ${label.toLowerCase()} account's API key from the IVR provider) in Vercel, then redeploy.` });
      continue;
    }
    const balance = await fetchBalance(line);
    checks.push({ label: `${label}: API key`, ok: balance.ok, detail: balance.ok ? `Accepted. Wallet: ${JSON.stringify(balance.data).slice(0, 200)}` : balance.error });
    const now = new Date();
    const report = await fetchCallReport(line, new Date(now.getTime() - 6 * 86_400_000), now);
    if (!report.ok) {
      checks.push({ label: `${label}: call report`, ok: false, detail: report.error });
      continue;
    }
    const first = report.rows[0];
    const parsed = first ? parseIvrRecord(first) : null;
    checks.push({
      label: `${label}: call report`,
      ok: true,
      detail: `${report.rows.length} call${report.rows.length === 1 ? "" : "s"} in the last 7 days.${first ? "" : ` Response: ${JSON.stringify(report.data).slice(0, 300)}`}`,
    });
    if (first) {
      checks.push({
        label: `${label}: reading calls`,
        ok: Boolean(parsed?.startedAt && parsed.status),
        detail: parsed
          ? `Latest row reads as ${parsed.startedAt?.toISOString() ?? "no time"}, caller ${displayMobile(parsed.callerPhone)}, key ${parsed.menuKey ?? "none"}, ${parsed.status ?? "no status"}${parsed.recording ? ", with a recording" : ""}. Fields: ${sample(first)}`
          : `The rows have no caller number the site recognises. Fields: ${sample(first)}`,
      });
    }
    checks.push({
      label: `${label}: click-to-call`,
      ok: Boolean(cfg[line].clickToCallCallerId),
      detail: cfg[line].clickToCallCallerId ? `Calls show ${cfg[line].clickToCallCallerId} to the customer` : "Set the click-to-call caller ID below once the IVR provider enables click-to-call on this account.",
    });
  }
  checks.push({
    label: "Live webhook",
    ok: Boolean(process.env.IVR_WEBHOOK_TOKEN),
    detail: process.env.IVR_WEBHOOK_TOKEN ? "IVR_WEBHOOK_TOKEN is set" : "Add IVR_WEBHOOK_TOKEN in Vercel to accept live calls from the IVR flow's WebHookUrl step.",
  });
  return checks;
}

function syncReport(results: LineSync[]) {
  if (!results.length) return { ok: false, created: 0, message: "No IVR is connected yet (Settings → IVR calls)." };
  const parts = results.map((r) =>
    r.ok
      ? [
          `${IVR_LINE_LABELS[r.line]}: ${r.rows} call${r.rows === 1 ? "" : "s"}, ${r.newCalls} new`,
          r.newLeads.length && `new leads ${r.newLeads.join(", ")}`,
          r.joined && `${r.joined} filed under existing leads`,
        ]
          .filter(Boolean)
          .join(", ")
      : `${IVR_LINE_LABELS[r.line]}: ${r.error}`,
  );
  const created = results.reduce((n, r) => n + r.newCalls, 0);
  if (created) refresh();
  return { ok: results.every((r) => r.ok), created, message: parts.join(" · ") };
}

/** Any team member may pull in recent calls; each call is saved once however often this runs. */
export async function syncIvrNow(days = 1) {
  await requireAdmin();
  return syncReport(await syncIvrCalls({ days }));
}

/**
 * Admin → Settings → IVR connection: pulls in every call since a date (yyyy-MM-dd, up to a year back). Saving is
 * idempotent, so a range that overlaps calls already in the admin only adds the missing ones. Calls older than a week
 * join a lead the caller already had but create no new leads, and no alerts go out for them.
 */
export async function syncIvrSince(from: string) {
  await requireAdmin("admin");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return { ok: false, created: 0, message: "Pick the date to sync from." };
  return syncReport(await syncIvrCalls({ from }));
}

/**
 * Admin → Settings → IVR connection: creates leads for calls that have none, such as calls older than a week brought
 * in by Sync from date. Each lead is dated at the caller's first call. See fileCallsWithoutLead.
 */
export async function createLeadsForOlderCalls() {
  await requireAdmin("admin");
  const results = await fileCallsWithoutLead();
  if (!results.length) return { ok: true, created: 0, message: "Every call already has a lead." };
  const parts = results.map((r) => {
    const range = r.created.length > 1 ? `${r.created[0]} … ${r.created.at(-1)}` : r.created[0];
    return [
      `${IVR_LINE_LABELS[r.line]}: ${r.calls} call${r.calls === 1 ? "" : "s"} without a lead`,
      `${r.created.length} new lead${r.created.length === 1 ? "" : "s"}${range ? ` (${range})` : ""}`,
      r.joined && `${r.joined} filed under a lead`,
      r.kept && `${r.kept} kept without one ("Create leads from calls" is off)`,
      r.error,
    ]
      .filter(Boolean)
      .join(", ");
  });
  const created = results.reduce((n, r) => n + r.created.length + r.joined, 0);
  if (created) refresh();
  return { ok: results.every((r) => !r.error), created, message: parts.join(" · ") };
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

export async function saveIvrSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin("admin");
  const locations = new Set((await getFormOptions()).locations.map((l) => l.slug));
  const lineSettings = (line: IvrLine): IvrLineSettings | string => {
    const numbers = str(fd, `${line}.numbers`)
      .split(/[\n,;]+/)
      .map((n) => n.replace(/\D/g, "").replace(/^0(?=\d{10}$)/, ""))
      .filter(Boolean);
    const menu: Record<string, string> = {};
    for (const k of KEYS) {
      const slug = str(fd, `${line}.menu.${k}`);
      if (slug && locations.has(slug)) menu[k] = slug;
    }
    const callerId = str(fd, `${line}.clickToCallCallerId`).replace(/\D/g, "");
    if (callerId && callerId.length < 8) return `${IVR_LINE_LABELS[line]} click-to-call caller ID looks too short.`;
    return { numbers: [...new Set(numbers)], menu, clickToCallCallerId: callerId };
  };
  const sales = lineSettings("sales");
  const service = lineSettings("service");
  if (typeof sales === "string") return fail(sales);
  if (typeof service === "string") return fail(service);
  const value: IvrSettings = { createLeads: bool(fd, "createLeads"), sales, service };
  await db
    .insert(settings)
    .values({ key: "ivr", value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  updateTag("settings");
  return ok("IVR settings saved.");
}

/**
 * Lead page "Call via IVR": the IVR provider rings the signed-in team member's phone, then connects the customer, showing the
 * line's IVR number, and records the call. The phone is remembered on their user for next time.
 */
export async function placeIvrCall(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const leadId = str(fd, "leadId");
  const agent = normaliseIndianMobile(str(fd, "agentPhone"));
  if (!agent) return fail("Enter your 10-digit mobile number: the IVR rings it first.");
  const [lead] = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
  if (!lead) return fail("Lead not found.");
  const customer = normaliseIndianMobile(lead.phone);
  if (!customer) return fail("The lead's number isn't a valid Indian mobile.");

  const line: IvrLine = leadSegment(lead.enquiryType) === "after_sales" ? "service" : "sales";
  const cfg = await getIvrSettings();
  if (!ivrConfigured(line)) return fail(`The ${line} IVR isn't connected (${ivrKeyVar(line)}).`);
  if (!cfg[line].clickToCallCallerId) return fail(`Click-to-call isn't set up for the ${line} IVR: add its caller ID in Settings → IVR calls.`);

  await db.update(users).set({ phone: agent }).where(eq(users.id, user.id));
  const r = await placeClickToCall(line, { agent, customer, callerId: cfg[line].clickToCallCallerId });
  const event: LeadEvent = {
    at: new Date().toISOString(),
    by: user.name,
    action: r.ok ? `Called the customer through the ${line} IVR (rang ${displayMobile(agent)} first)` : `IVR call could not be placed: ${r.error}`,
  };
  await db.transaction(async (tx) => {
    if (r.ok) {
      await tx.insert(ivrCalls).values({
        line,
        direction: "outbound",
        providerCallId: r.messageId,
        startedAt: new Date(),
        callerPhone: customer,
        ivrNumber: cfg[line].clickToCallCallerId,
        agentPhone: agent,
        status: "initiated",
        providerStatus: r.detail,
        leadId: lead.id,
        source: "click_to_call",
        placedBy: user.name,
      }).onConflictDoNothing();
    }
    await tx.update(leads).set({ history: sql`${leads.history} || ${JSON.stringify([event])}::jsonb`, updatedAt: new Date() }).where(eq(leads.id, lead.id));
  });
  refresh();
  return r.ok ? ok(`Calling you on ${displayMobile(agent)} now. Answer, and the IVR connects you to ${lead.name === "IVR caller" ? "the customer" : lead.name}.`) : fail(`The IVR provider didn't place the call: ${r.error}`);
}
