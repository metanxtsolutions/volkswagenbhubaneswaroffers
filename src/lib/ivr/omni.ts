import "server-only";
import type { IvrLine } from "@/db/schema";
import { redactSecrets } from "@/lib/whatsapp/redact";
import { todayIST } from "@/lib/utils";
import { extractRows } from "./parse";
import { istNoon, reportChunks } from "./range";

/*
 * Cloud IVR provider API (inbound call report, wallet balance and click-to-call). No IVR is connected for Volkswagen
 * Bhubaneswar yet. The sales and service IVRs are separate provider accounts, each with its own API key, sent as
 * "Authorization: Bearer <key>":
 *   IVR_API_URL                              the provider's API host, e.g. https://ivr.example.com
 *   IVR_SALES_API_KEY, IVR_SERVICE_API_KEY   the API key of each account
 * A line is connected only when IVR_API_URL and its key are both set. Without them every function here reports
 * "not set up" and never throws, so the admin, the cron and saving leads carry on as normal.
 * Everything here runs on the server, so the keys never reach the browser.
 */

export const IVR_LINE_LABELS: Record<IvrLine, string> = { sales: "Sales", service: "Service" };

const KEY_VARS: Record<IvrLine, string> = { sales: "IVR_SALES_API_KEY", service: "IVR_SERVICE_API_KEY" };

export function ivrApiUrl() {
  return (process.env.IVR_API_URL || "").trim().replace(/\/$/, "");
}

export function ivrKeyVar(line: IvrLine) {
  return KEY_VARS[line];
}

export function ivrConfigured(line: IvrLine) {
  return Boolean(process.env[KEY_VARS[line]] && /^https:\/\//.test(ivrApiUrl()));
}

/** The provider's host for the admin ("ivr.example.com"), or null while IVR_API_URL is not set. */
export function ivrApiHost() {
  try {
    return new URL(ivrApiUrl()).host || null;
  } catch {
    return null;
  }
}

export type IvrResponse = { ok: boolean; status: number; data: unknown };

/** Authenticated request to one line's provider account. Never throws. */
export async function ivrRequest(line: IvrLine, path: string, init: { method?: "GET" | "POST"; json?: unknown; form?: FormData } = {}): Promise<IvrResponse> {
  const key = process.env[KEY_VARS[line]];
  if (!key) return { ok: false, status: 0, data: { error: `Not set up yet: ${KEY_VARS[line]} is not set` } };
  if (!ivrApiHost()) return { ok: false, status: 0, data: { error: "Not set up yet: IVR_API_URL is not set" } };
  try {
    const res = await fetch(`${ivrApiUrl()}${path}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json", ...(init.json !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: init.form ?? (init.json !== undefined ? JSON.stringify(init.json) : undefined),
      signal: AbortSignal.timeout(25_000),
      cache: "no-store",
    });
    const text = await res.text();
    let data: unknown = text.slice(0, 4000);
    try {
      data = JSON.parse(text);
    } catch {}
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    return { ok: false, status: 0, data: { error: e instanceof Error ? e.message : "Network error" } };
  }
}

/** The reason in a failed response: the provider answers { errorCode, statusMessage }, { error }, { message } or plain text. */
export function ivrError(r: IvrResponse) {
  const d = r.data as { statusMessage?: string; message?: string; error?: string | { message?: string }; title?: string } | string | null;
  const msg =
    typeof d === "string"
      ? d
      : (d?.statusMessage ?? d?.message ?? (typeof d?.error === "string" ? d.error : d?.error?.message) ?? d?.title ?? "");
  return `${msg || "No details"}${r.status ? ` (HTTP ${r.status})` : ""}`.slice(0, 300);
}

/** yyyy-MM-dd in India time, the date format of the provider's report filters. */
export function istDate(d: Date) {
  return todayIST(d);
}

export type ReportResult = { ok: true; rows: Record<string, unknown>[]; data: unknown } | { ok: false; error: string };

/** Inbound IVR calls between two dates (inclusive, India time), as the provider's IVR CDR report lists them. */
export async function fetchCallReport(line: IvrLine, from: Date, to: Date): Promise<ReportResult> {
  const r = await ivrRequest(line, "/api/v1/Ivr/Inbound/getivrreports", {
    method: "POST",
    json: { fromDate: istDate(from), toDate: istDate(to), exportToCsv: false },
  });
  if (!r.ok) return { ok: false, error: ivrError(r) };
  const d = r.data as { errorCode?: string | number; statusMessage?: string } | null;
  const rows = extractRows(r.data);
  // A 200 that carries an error code and no rows is a refusal ("no access", "invalid dates"…).
  if (!rows.length && d && typeof d === "object" && d.errorCode !== undefined && !["0", "000", "200"].includes(String(d.errorCode)) && d.statusMessage) {
    return { ok: false, error: ivrError(r) };
  }
  return { ok: true, rows, data: r.data };
}

/**
 * Inbound calls over any range, fetched a month at a time and returned oldest month first, so a long backfill never
 * depends on one oversized report. One request already covers two months today; this keeps it working as calls grow.
 */
export async function fetchCallReportRange(line: IvrLine, from: Date, to: Date): Promise<ReportResult> {
  const rows: Record<string, unknown>[] = [];
  let data: unknown = null;
  for (const [start, end] of reportChunks(from, to)) {
    const r = await fetchCallReport(line, istNoon(start), istNoon(end));
    if (!r.ok) return r;
    rows.push(...r.rows);
    data = r.data;
  }
  return { ok: true, rows, data };
}

export async function fetchBalance(line: IvrLine) {
  const r = await ivrRequest(line, "/api/v1/user/balance");
  return r.ok ? { ok: true as const, data: redactSecrets(r.data) } : { ok: false as const, error: ivrError(r) };
}

export type ClickToCallResult = { ok: true; messageId: string | null; detail: string } | { ok: false; error: string };

/**
 * Click-to-call: the provider rings the team member first (`agent`), then the customer, from `callerId`, and records
 * the call. Numbers go as 91XXXXXXXXXX. Needs click-to-call enabled on the provider account.
 */
export async function placeClickToCall(line: IvrLine, p: { agent: string; customer: string; callerId: string }): Promise<ClickToCallResult> {
  const intl = (n: string) => (/^[6-9]\d{9}$/.test(n) ? `91${n}` : n.replace(/\D/g, ""));
  const form = new FormData();
  form.set("AgentNumber", intl(p.agent));
  form.set("ReceiverNumber", intl(p.customer));
  form.set("CallerId", p.callerId.replace(/\D/g, ""));
  form.set("IsCallRecording", "1");
  form.set("IsAgentCallFirst", "1");
  const r = await ivrRequest(line, "/api/v1/Ctc/CtcCall/MakeCtcCall", { method: "POST", form });
  const d = r.data as { errorCode?: string | number | null; statusMessage?: string; response?: { number?: string; messageId?: string }[] } | null;
  const code = d && typeof d === "object" ? d.errorCode : undefined;
  const refused = code !== undefined && code !== null && !["", "0", "000", "200"].includes(String(code));
  if (!r.ok || refused) return { ok: false, error: ivrError(r) };
  const messageId = d && typeof d === "object" ? d.response?.find((x) => x.messageId)?.messageId ?? null : null;
  return { ok: true, messageId, detail: (d && typeof d === "object" && d.statusMessage) || "Call placed" };
}
