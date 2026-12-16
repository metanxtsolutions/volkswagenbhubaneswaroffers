import "server-only";
import { DEFAULT_SITE, type SiteSettings } from "@/lib/settings-types";
import { siteUrl } from "@/lib/utils";
import { apiError, apiRequest, whatsappApiHost, whatsappApiUrl } from "@/lib/whatsapp/meta";
import { redactSecrets } from "@/lib/whatsapp/redact";
import { TEMPLATE_LANGUAGE, templateCreatePayload, templateDefinitions } from "@/lib/whatsapp/templates";

/*
 * Admin checks against the WhatsApp API account: is the key accepted, is the number on it, and have the message
 * templates been approved. They run on the server, so the key stays in the hosting environment, and they send nothing.
 */

export type ConnectionCheck = { label: string; ok: boolean; detail: string };
export type ConnectionResult = { at: number; api: string; checks: ConnectionCheck[]; details: Record<string, unknown> };

const version = () => process.env.WHATSAPP_GRAPH_VERSION || "v26.0";
const isMeta = () => whatsappApiUrl().includes("graph.facebook.com");
const compact = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v)).slice(0, 240);

export async function checkConnection(): Promise<ConnectionResult> {
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID ?? "";
  const accountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID ?? "";
  const result: ConnectionResult = { at: Date.now(), api: whatsappApiHost(), checks: [], details: {} };
  const add = (label: string, ok: boolean, detail: string) => result.checks.push({ label, ok, detail });

  add("API key", Boolean(process.env.WHATSAPP_ACCESS_TOKEN), process.env.WHATSAPP_ACCESS_TOKEN ? "Set" : "WHATSAPP_ACCESS_TOKEN is not set in the hosting environment");
  add("Phone number ID", Boolean(phoneId), phoneId || "WHATSAPP_PHONE_NUMBER_ID is not set");
  add("WhatsApp account ID", Boolean(accountId), accountId || "WHATSAPP_BUSINESS_ACCOUNT_ID is not set");
  if (!process.env.WHATSAPP_ACCESS_TOKEN) return result;

  if (!isMeta()) {
    // A Meta partner's API: wallet balance and the channels (numbers) on the account.
    const balance = await apiRequest("/api/v1/user/balance");
    add("Wallet balance", balance.ok, balance.ok ? compact(redactSecrets(balance.data)) : apiError(balance));
    const channels = await apiRequest(`/${version()}/channels`);
    const onAccount = channels.ok && Boolean(phoneId) && JSON.stringify(channels.data).includes(phoneId);
    add(
      "Number on the account",
      onAccount,
      !channels.ok ? apiError(channels) : onAccount ? "The phone number ID is on this account" : "The phone number ID was not found in the account's channels",
    );
    result.details = { balance: redactSecrets(balance.data), channels: redactSecrets(channels.data) };
  } else if (phoneId) {
    const number = await apiRequest(`/${version()}/${phoneId}?fields=display_phone_number,verified_name,quality_rating,messaging_limit_tier`);
    const n = number.data as { display_phone_number?: string; verified_name?: string };
    add("Number on the account", number.ok, number.ok ? `${n.verified_name ?? ""} ${n.display_phone_number ?? ""}`.trim() : apiError(number));
    result.details = { number: redactSecrets(number.data) };
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

export type TemplateRow = { name: string; status: string; category?: string; reason?: string };
export type TemplateStatus = { at: number; ok: boolean; error?: string; siteUrl: string; rows: TemplateRow[] };

/** Numbers and address baked into the templates: the admin's contact settings, falling back to the defaults. */
function definitions(site: SiteSettings) {
  return templateDefinitions({
    salesPhone: site.salesPhone || DEFAULT_SITE.salesPhone,
    servicePhone: site.servicePhone || DEFAULT_SITE.servicePhone,
    siteUrl: siteUrl("/").replace(/\/$/, ""),
  });
}

export async function templateStatus(site: SiteSettings): Promise<TemplateStatus> {
  const defs = definitions(site);
  const base = { at: Date.now(), siteUrl: siteUrl("/").replace(/\/$/, "") };
  const accountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  if (!accountId) return { ...base, ok: false, error: "WHATSAPP_BUSINESS_ACCOUNT_ID is not set", rows: defs.map((d) => ({ name: d.name, status: "UNKNOWN" })) };

  const res = await apiRequest(`/${version()}/${accountId}/message_templates?fields=name,status,category,language,rejected_reason&limit=200`);
  if (!res.ok) return { ...base, ok: false, error: apiError(res), rows: defs.map((d) => ({ name: d.name, status: "UNKNOWN" })) };

  const found = ((res.data as { data?: { name: string; status?: string; category?: string; language?: string; rejected_reason?: string }[] })?.data ?? []);
  return {
    ...base,
    ok: true,
    rows: defs.map((d) => {
      const t = found.find((e) => e.name === d.name && (e.language ?? TEMPLATE_LANGUAGE) === TEMPLATE_LANGUAGE);
      return {
        name: d.name,
        status: t?.status ?? "MISSING",
        category: t?.category,
        reason: t?.rejected_reason && t.rejected_reason !== "NONE" ? t.rejected_reason : undefined,
      };
    }),
  };
}

/** Sends one template for Meta's review. */
export async function submitTemplate(site: SiteSettings, name: string) {
  const def = definitions(site).find((d) => d.name === name);
  if (!def) return { ok: false, message: "Unknown template" };
  const accountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  if (!accountId) return { ok: false, message: "WHATSAPP_BUSINESS_ACCOUNT_ID is not set" };
  const res = await apiRequest(`/${version()}/${accountId}/message_templates`, { method: "POST", body: templateCreatePayload(def) });
  const status = (res.data as { status?: string } | null)?.status;
  return res.ok ? { ok: true, message: `Submitted${status ? `: ${status}` : ""}` } : { ok: false, message: apiError(res) };
}
