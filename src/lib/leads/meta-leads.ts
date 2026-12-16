import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { deletedMetaLeads, leads, type Lead, type LeadEvent } from "@/db/schema";
import { getFormOptions, getSiteSettings, getWhatsAppSettings } from "@/lib/data/public";
import { nextLeadCode } from "@/lib/leads/codes";
import { isMetaTestLead, META_LEAD_FIELDS, metaLeadHistoryAction, metaLeadValues, type MetaLead } from "@/lib/leads/meta-lead-map";
import { leadRecipients, notifyDealership } from "@/lib/leads/notify";
import { dispatchDue, dispatchLeadNotifications, queueLeadNotifications } from "@/lib/whatsapp/outbox";

/*
 * Meta lead ads (instant forms) → the site's leads table, so they get a Lead ID, WhatsApp alerts and the Campaigns
 * report like website enquiries. Meta calls /api/meta/leadgen within seconds of each lead (webhook); the daily cron
 * and Admin → Leads → Sync from Meta fetch recent leads again to catch any webhook that never arrived. Each Meta lead
 * is saved once (unique meta_lead_id), however often it is seen. Leads deleted in the admin (deleted_meta_leads) and
 * test leads from Meta's Lead Ads Testing Tool are skipped.
 *
 * Needs META_LEADS_PAGE_ID and META_LEADS_ACCESS_TOKEN: a system user token from the business's own Meta app with
 * leads_retrieval, pages_show_list, pages_read_engagement, pages_manage_metadata and ads_read (README → Meta lead ads).
 */

export function metaLeadsConfig() {
  const token = process.env.META_LEADS_ACCESS_TOKEN;
  const pageId = process.env.META_LEADS_PAGE_ID;
  if (!token || !pageId) return null;
  return { token, pageId, version: process.env.META_GRAPH_VERSION || "v26.0" };
}

type Config = NonNullable<ReturnType<typeof metaLeadsConfig>>;
type GraphResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };
type Page<T> = { data?: T[]; paging?: { next?: string } };

/** GET or POST to the Graph API. Never throws. `pathOrUrl` is a path, or a paging.next URL Meta returned. */
async function graph<T>(cfg: Config, pathOrUrl: string, token: string, init: { method?: "GET" | "POST"; params?: Record<string, string> } = {}): Promise<GraphResult<T>> {
  const url = new URL(pathOrUrl.startsWith("https://") ? pathOrUrl : `https://graph.facebook.com/${cfg.version}${pathOrUrl}`);
  if (!url.hostname.endsWith("facebook.com")) return { ok: false, status: 0, error: "Unexpected paging URL" };
  for (const [k, v] of Object.entries(init.params ?? {})) url.searchParams.set(k, v);
  try {
    const res = await fetch(url, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; code?: number } };
    if (!res.ok || body.error) {
      const e = body.error;
      return { ok: false, status: res.status, error: e ? `${e.message ?? "Graph API error"}${e.code ? ` (#${e.code})` : ""}` : `HTTP ${res.status}` };
    }
    return { ok: true, data: body };
  } catch (e) {
    return { ok: false, status: 0, error: e instanceof Error ? e.message : "Network error" };
  }
}

let pageTokenCache: { token: string; until: number } | null = null;

/**
 * The Page access token that reads leads. A system user (or user) token is exchanged for the Page's own token; a
 * Page token configured directly is used as it is.
 */
async function pageToken(cfg: Config) {
  if (pageTokenCache && pageTokenCache.until > Date.now()) return pageTokenCache.token;
  const r = await graph<{ access_token?: string }>(cfg, `/${cfg.pageId}`, cfg.token, { params: { fields: "access_token" } });
  const token = r.ok && r.data.access_token ? r.data.access_token : cfg.token;
  pageTokenCache = { token, until: Date.now() + 30 * 60_000 };
  return token;
}

/** Follows paging.next, at most `maxPages` pages. */
async function allPages<T>(cfg: Config, first: GraphResult<Page<T>>, token: string, maxPages: number) {
  if (!first.ok) return first;
  const rows = [...(first.data.data ?? [])];
  let next = first.data.paging?.next;
  for (let i = 1; next && i < maxPages; i++) {
    const r = await graph<Page<T>>(cfg, next, token);
    if (!r.ok) return r;
    rows.push(...(r.data.data ?? []));
    next = r.data.paging?.next;
  }
  return { ok: true as const, data: rows };
}

export type LeadForm = { id: string; name?: string; status?: string; leads_count?: number };

export async function listLeadForms(cfg: Config) {
  const token = await pageToken(cfg);
  const first = await graph<Page<LeadForm>>(cfg, `/${cfg.pageId}/leadgen_forms`, token, { params: { fields: "id,name,status,leads_count", limit: "100" } });
  return allPages(cfg, first, token, 5);
}

async function listFormLeads(cfg: Config, formId: string, sinceSeconds: number) {
  const token = await pageToken(cfg);
  const filtering = JSON.stringify([{ field: "time_created", operator: "GREATER_THAN", value: sinceSeconds }]);
  const first = await graph<Page<MetaLead>>(cfg, `/${formId}/leads`, token, { params: { fields: META_LEAD_FIELDS, limit: "100", filtering } });
  return allPages(cfg, first, token, 20);
}

export async function fetchMetaLead(cfg: Config, leadgenId: string) {
  return graph<MetaLead>(cfg, `/${encodeURIComponent(leadgenId)}`, await pageToken(cfg), { params: { fields: META_LEAD_FIELDS } });
}

export type ImportResult = { status: "created"; lead: Lead } | { status: "duplicate" } | { status: "skipped"; reason: string };

/** Alerts go out only for leads this recent, the same 24 hours after which queued WhatsApp messages expire. */
const ALERT_WINDOW_MS = 24 * 60 * 60_000;

/**
 * Saves a Meta lead once and sends the same alerts as a website enquiry: the customer's WhatsApp confirmation, the
 * team's WhatsApp alert and the dealership email. Not sent to the Conversions API: Meta already has the lead.
 */
export async function importMetaLead(raw: MetaLead): Promise<ImportResult> {
  if (isMetaTestLead(raw)) return { status: "skipped", reason: "a test lead from Meta's Lead Ads Testing Tool" };
  const [[seen], [deleted]] = await Promise.all([
    db.select({ id: leads.id }).from(leads).where(eq(leads.metaLeadId, raw.id)).limit(1),
    db.select({ leadCode: deletedMetaLeads.leadCode }).from(deletedMetaLeads).where(eq(deletedMetaLeads.metaLeadId, raw.id)).limit(1),
  ]);
  if (seen) return { status: "duplicate" };
  if (deleted) return { status: "skipped", reason: `deleted in the admin as ${deleted.leadCode}` };

  const [options, whatsapp, site] = await Promise.all([getFormOptions(), getWhatsAppSettings(), getSiteSettings()]);
  const values = metaLeadValues(raw, options.vehicles);
  // A lead the sync finds days later is saved quietly: a "we received your enquiry" message or a team alert that
  // late would confuse the customer and the team, who may already have called from Meta's Leads Centre.
  const fresh = Date.now() - values.createdAt.getTime() < ALERT_WINDOW_MS;
  const leadCode = await nextLeadCode(values.enquiryType);
  const now = new Date().toISOString();
  const history: LeadEvent[] = [
    { at: now, by: "meta", action: metaLeadHistoryAction(raw) },
    ...(fresh ? [] : [{ at: now, by: "meta", action: "Saved by the Meta sync more than a day after the enquiry, so no WhatsApp or email alert was sent" }]),
  ];

  // The webhook and the sync can race: the unique meta_lead_id makes the second insert a no-op.
  const lead = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(leads)
      .values({ ...values, leadCode, history })
      .onConflictDoNothing({ target: leads.metaLeadId })
      .returning();
    if (row && fresh) await queueLeadNotifications(tx, row, whatsapp, null);
    return row;
  });
  if (!lead) return { status: "duplicate" };
  if (!fresh) return { status: "created", lead };

  const [emailed] = await Promise.all([
    notifyDealership(lead, leadRecipients(site.notifyEmails)),
    dispatchLeadNotifications(lead.id)
      .then(() => dispatchDue(10))
      .catch((e) => console.error("[meta-leads] WhatsApp dispatch failed", lead.leadCode, e)),
  ]);
  if (emailed) await db.update(leads).set({ notified: true }).where(eq(leads.id, lead.id));
  return { status: "created", lead };
}

/** Fetches one lead Meta told us about (webhook) and saves it. Never throws. */
export async function importMetaLeadById(leadgenId: string) {
  const cfg = metaLeadsConfig();
  if (!cfg) return { ok: false as const, error: "Meta lead ads are not set up yet (META_LEADS_ACCESS_TOKEN, META_LEADS_PAGE_ID)" };
  const r = await fetchMetaLead(cfg, leadgenId);
  if (!r.ok) return { ok: false as const, error: r.error };
  try {
    const result = await importMetaLead(r.data);
    return { ok: true as const, result };
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : "Saving the lead failed" };
  }
}

/** `configured` is false while META_LEADS_ACCESS_TOKEN / META_LEADS_PAGE_ID are missing: nothing ran, nothing failed. */
export type SyncResult = { ok: boolean; configured: boolean; forms: number; checked: number; created: string[]; errors: string[] };

/** Fetches every form's leads from the last `days` days and saves the ones the site doesn't have yet. */
export async function syncMetaLeads({ days = 3 }: { days?: number } = {}): Promise<SyncResult> {
  const cfg = metaLeadsConfig();
  if (!cfg) return { ok: true, configured: false, forms: 0, checked: 0, created: [], errors: [] };
  const forms = await listLeadForms(cfg);
  if (!forms.ok) return { ok: false, configured: true, forms: 0, checked: 0, created: [], errors: [`Lead forms: ${forms.error}`] };

  // Meta keeps leads for 90 days.
  const since = Math.floor(Date.now() / 1000) - Math.min(Math.max(days, 1), 90) * 86_400;
  const result: SyncResult = { ok: true, configured: true, forms: 0, checked: 0, created: [], errors: [] };
  for (const form of forms.data) {
    if (form.leads_count === 0) continue;
    result.forms++;
    const r = await listFormLeads(cfg, form.id, since);
    if (!r.ok) {
      result.errors.push(`${form.name ?? form.id}: ${r.error}`);
      continue;
    }
    for (const raw of r.data) {
      result.checked++;
      try {
        const imported = await importMetaLead(raw);
        if (imported.status === "created") result.created.push(imported.lead.leadCode);
      } catch (e) {
        result.errors.push(`Lead ${raw.id}: ${e instanceof Error ? e.message : "could not be saved"}`);
      }
    }
  }
  result.ok = result.errors.length === 0;
  return result;
}

export type MetaCheck = { label: string; ok: boolean; detail: string };

/** Read-only checks for Admin → Settings: token, Page, forms, lead access and the webhook. Saves nothing. */
export async function checkMetaLeads(): Promise<MetaCheck[]> {
  const cfg = metaLeadsConfig();
  const checks: MetaCheck[] = [
    {
      label: "Settings",
      ok: Boolean(cfg),
      detail: cfg ? `Page ${cfg.pageId}, Graph API ${cfg.version}` : "Not set up yet. Set META_LEADS_ACCESS_TOKEN and META_LEADS_PAGE_ID in Vercel, then redeploy.",
    },
  ];
  if (!cfg) return checks;

  const page = await graph<{ name?: string; access_token?: string }>(cfg, `/${cfg.pageId}`, cfg.token, { params: { fields: "name,access_token" } });
  checks.push({
    label: "Page access",
    ok: page.ok,
    detail: page.ok ? `${page.data.name ?? cfg.pageId}${page.data.access_token ? "" : " (using the configured token as the Page token)"}` : `${page.error}. Give the system user this Page.`,
  });

  const forms = await listLeadForms(cfg);
  checks.push({
    label: "Lead forms",
    ok: forms.ok,
    detail: forms.ok ? `${forms.data.length} form(s): ${forms.data.slice(0, 4).map((f) => f.name ?? f.id).join(", ")}${forms.data.length > 4 ? "…" : ""}` : forms.error,
  });

  if (forms.ok) {
    const withLeads = forms.data.find((f) => (f.leads_count ?? 0) > 0) ?? forms.data[0];
    if (withLeads) {
      const read = await graph<Page<MetaLead>>(cfg, `/${withLeads.id}/leads`, await pageToken(cfg), { params: { fields: "id,created_time", limit: "1" } });
      checks.push({
        label: "Read leads",
        ok: read.ok,
        detail: read.ok ? `OK (${withLeads.name ?? withLeads.id})` : `${read.error}. Needs leads_retrieval, and the app allowed under the Page's Leads access settings.`,
      });
    }
  }

  const subs = await graph<Page<{ name?: string; subscribed_fields?: string[] }>>(cfg, `/${cfg.pageId}/subscribed_apps`, await pageToken(cfg));
  const leadgenApps = subs.ok ? subs.data.data?.filter((a) => a.subscribed_fields?.includes("leadgen")) ?? [] : [];
  checks.push({
    label: "Page webhook",
    ok: leadgenApps.length > 0,
    detail: subs.ok
      ? leadgenApps.length
        ? `Sends new leads to: ${leadgenApps.map((a) => a.name ?? "app").join(", ")}`
        : "The Page doesn't send leads to the app yet: use Connect lead webhook below."
      : subs.error,
  });
  checks.push({
    label: "Webhook secrets",
    ok: Boolean(process.env.META_APP_SECRET && process.env.META_WEBHOOK_VERIFY_TOKEN),
    detail:
      process.env.META_APP_SECRET && process.env.META_WEBHOOK_VERIFY_TOKEN
        ? "META_APP_SECRET and META_WEBHOOK_VERIFY_TOKEN are set"
        : "Set META_APP_SECRET and META_WEBHOOK_VERIFY_TOKEN in Vercel",
  });
  return checks;
}

/** Subscribes the Page to the app's leadgen webhook (the app's callback URL is set in the Meta app dashboard). */
export async function subscribePageToLeads() {
  const cfg = metaLeadsConfig();
  if (!cfg) return { ok: false, message: "Set META_LEADS_ACCESS_TOKEN and META_LEADS_PAGE_ID first." };
  const r = await graph<{ success?: boolean }>(cfg, `/${cfg.pageId}/subscribed_apps`, await pageToken(cfg), {
    method: "POST",
    params: { subscribed_fields: "leadgen" },
  });
  return r.ok ? { ok: true, message: "The Page now sends new leads to the app's webhook." } : { ok: false, message: r.error };
}
