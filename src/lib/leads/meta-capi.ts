import "server-only";
import { createHash } from "node:crypto";
import type { Lead } from "@/db/schema";
import { metaClick, type ConversionOutcome } from "@/lib/leads/conversions";
import { siteUrl } from "@/lib/utils";

/*
 * Meta Conversions API: sends each website lead to Meta from the server as soon as it is saved, so Meta still
 * receives it when an ad blocker or a closed tab stops the browser pixel. The pixel's events carry the same event ID
 * (the lead code), so Meta counts each lead once. Needs the pixel ID (Admin → Settings) and META_CAPI_ACCESS_TOKEN,
 * a server-only token from Events Manager. Contact details are SHA-256 hashed before they leave the server.
 *
 * Later outcomes (qualified, booked, converted) are sent when the team changes the lead's status: see outcomeEvents
 * below and lib/leads/meta-outcomes.ts.
 */

const GRAPH_VERSION = "v26.0";

/** What the visitor's request adds for matching the lead to a Meta account. */
export type VisitorContext = { ip: string; userAgent: string; fbp?: string; fbc?: string };

const hashed = (v: string | undefined) => (v ? [createHash("sha256").update(v).digest("hex")] : undefined);
/** Meta's normalisation for names: lowercase letters only. */
const nameKey = (v: string | undefined) => v?.toLowerCase().replace(/[^\p{L}\p{M}]/gu, "");

/** fbc when the pixel's _fbc cookie isn't available: the lead's own fbclid, else the newest one in its journey. */
function savedFbc(lead: Lead) {
  if (lead.fbclid) return `fb.1.${lead.createdAt.getTime()}.${lead.fbclid}`;
  const click = metaClick(lead);
  return click ? `fb.1.${(click.at ?? lead.createdAt).getTime()}.${click.fbclid}` : undefined;
}

function userData(lead: Lead, visitor: VisitorContext) {
  const [first, ...rest] = lead.name.trim().split(/\s+/);
  return {
    ph: hashed(`91${lead.phone}`),
    em: hashed(lead.email?.trim().toLowerCase()),
    fn: hashed(nameKey(first)),
    ln: hashed(nameKey(rest.at(-1))),
    country: hashed("in"),
    client_ip_address: visitor.ip || undefined,
    client_user_agent: visitor.userAgent || undefined,
    fbp: visitor.fbp,
    // The pixel sets _fbc when a visitor lands from a Meta ad; the saved fbclid covers visits where it didn't.
    fbc: visitor.fbc || savedFbc(lead),
  };
}

/** Lead for every enquiry, plus Schedule for test drives: the same events the browser pixel sends. */
export function leadEvents(lead: Lead, visitor: VisitorContext) {
  const base = {
    event_time: Math.floor(lead.createdAt.getTime() / 1000),
    event_id: lead.leadCode,
    action_source: "website",
    event_source_url: siteUrl(lead.sourcePage ?? "/"),
    user_data: userData(lead, visitor),
  };
  return [
    { event_name: "Lead", ...base, custom_data: { content_name: lead.vehicleName ?? lead.enquiryType, content_category: lead.enquiryType } },
    ...(lead.enquiryType === "test_drive" ? [{ event_name: "Schedule", ...base }] : []),
  ];
}

export type OutcomeEvent = { outcome: ConversionOutcome; eventName: string; value: number | null };

/**
 * Events for outcomes a lead reached in the admin, sent when its status changes. They are website events, the later
 * steps of the website enquiry, so they can back custom conversions that website lead campaigns optimise for (Meta's
 * CRM "conversion leads" format is only for Instant Form leads). They carry the visitor's saved browser and click ID,
 * the time of the status change (Meta takes events up to 7 days old) and an event ID per lead and outcome, so Meta
 * counts each outcome once even if it is sent twice.
 */
export function outcomeEvents(lead: Lead, outcomes: OutcomeEvent[], at: Date) {
  const user = userData(lead, { ip: "", userAgent: lead.userAgent ?? "" });
  return outcomes.map((o) => ({
    event_name: o.eventName,
    event_time: Math.floor(at.getTime() / 1000),
    event_id: `${lead.leadCode}-${o.outcome}`,
    action_source: "website",
    event_source_url: siteUrl(lead.sourcePage ?? "/"),
    user_data: user,
    custom_data: {
      lead_stage: o.outcome,
      content_name: lead.vehicleName ?? lead.enquiryType,
      content_category: lead.enquiryType,
      ...(o.value == null ? {} : { value: o.value, currency: "INR" }),
    },
  }));
}

/** True when the server can send to Meta: an access token and a numeric pixel ID. */
export function metaCapiConfigured(pixelId: string) {
  return Boolean(process.env.META_CAPI_ACCESS_TOKEN) && /^\d+$/.test(pixelId);
}

export type MetaSendResult = { ok: boolean; test: boolean; error?: string };

/** Meta's own explanation of a rejected request, short enough for the lead's activity log. */
function metaError(status: number, body: string) {
  try {
    const e = (JSON.parse(body) as { error?: { message?: string; error_user_msg?: string } }).error;
    const msg = e?.error_user_msg || e?.message;
    if (msg) return `HTTP ${status}: ${msg.slice(0, 200)}`;
  } catch {
    // Not JSON: fall back to the status code.
  }
  return `HTTP ${status}`;
}

/** Posts events to the pixel's dataset. Never throws; returns null when the Conversions API isn't set up. */
async function postEvents(pixelId: string, data: unknown[], ref: string): Promise<MetaSendResult | null> {
  if (!metaCapiConfigured(pixelId)) return null;
  const testCode = process.env.META_CAPI_TEST_EVENT_CODE;
  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.META_CAPI_ACCESS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ data, ...(testCode ? { test_event_code: testCode } : {}) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) return { ok: true, test: Boolean(testCode) };
    const body = (await res.text().catch(() => "")).slice(0, 1000);
    console.error("[meta-capi] send failed", ref, res.status, body.slice(0, 500));
    return { ok: false, test: Boolean(testCode), error: metaError(res.status, body) };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("[meta-capi] send failed", ref, message);
    return { ok: false, test: Boolean(testCode), error: message.slice(0, 200) };
  }
}

/** Sends a lead's events to Meta. Never throws: the lead is already saved, so a failure is only logged. */
export async function sendLeadToMeta(lead: Lead, visitor: VisitorContext, pixelId: string) {
  return (await postEvents(pixelId, leadEvents(lead, visitor), lead.leadCode))?.ok ?? false;
}

/** Sends outcome events for one lead in one request. Never throws; null when the Conversions API isn't set up. */
export async function sendOutcomesToMeta(lead: Lead, outcomes: OutcomeEvent[], at: Date, pixelId: string) {
  if (!outcomes.length) return null;
  return postEvents(pixelId, outcomeEvents(lead, outcomes, at), lead.leadCode);
}
