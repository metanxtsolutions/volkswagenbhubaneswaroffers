import "server-only";
import { currentTemplate, TEMPLATE_LANGUAGE, templateParamFormat, variableOrder } from "@/lib/whatsapp/templates";

/*
 * WhatsApp Cloud API adapter: Meta's own API, or a provider that passes the same requests through to Meta
 * (set WHATSAPP_API_URL to the provider's API host and use its API key as WHATSAPP_ACCESS_TOKEN). With neither variable
 * set, WhatsApp is simply not configured: nothing is queued or sent, and leads save as normal.
 * Everything here runs on the server: the token and phone number ID come from environment variables without the
 * NEXT_PUBLIC_ prefix, so they never reach the browser.
 */

export type SendResult =
  | { ok: true; messageId: string }
  | { ok: false; code: string; error: string; retryable: boolean; uncertain?: boolean };

export function whatsappConfig() {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) return null;
  return {
    token,
    phoneNumberId,
    version: process.env.WHATSAPP_GRAPH_VERSION || "v26.0",
    baseUrl: whatsappApiUrl(),
  };
}

/** Base URL of the Cloud API: Meta by default, or the provider set in WHATSAPP_API_URL. */
export function whatsappApiUrl() {
  return (process.env.WHATSAPP_API_URL || "https://graph.facebook.com").replace(/\/$/, "");
}

export function whatsappApiHost() {
  try {
    return new URL(whatsappApiUrl()).host;
  } catch {
    return whatsappApiUrl();
  }
}

export type ApiResponse = { ok: boolean; status: number; data: unknown };

/** Authenticated request to the Cloud API (or the provider's extra endpoints), for admin checks. Never throws. */
export async function apiRequest(path: string, init: { method?: "GET" | "POST"; body?: unknown } = {}): Promise<ApiResponse> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  if (!token) return { ok: false, status: 0, data: { error: { message: "WHATSAPP_ACCESS_TOKEN is not set" } } };
  try {
    const res = await fetch(`${whatsappApiUrl()}${path}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      signal: AbortSignal.timeout(15_000),
    });
    const text = await res.text();
    let data: unknown = text.slice(0, 2000);
    try {
      data = JSON.parse(text);
    } catch {}
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    return { ok: false, status: 0, data: { error: { message: e instanceof Error ? e.message : "Network error" } } };
  }
}

/**
 * The reason given in a failed response: Meta's error object, a provider's own shape (some partners answer
 * { response: [{ status, message, statusCode }] }), or a plain-text body. HTML error pages are ignored.
 */
export function errorMessage(data: unknown): string | undefined {
  if (typeof data === "string") return /^\s*</.test(data) ? undefined : data.trim().slice(0, 300) || undefined;
  if (!data || typeof data !== "object") return undefined;
  const d = data as Record<string, unknown>;
  if (d.error && typeof d.error === "object") {
    const e = d.error as { message?: string; error_user_msg?: string; error_data?: { details?: string } };
    const text = [e.error_user_msg || e.message, e.error_data?.details].filter(Boolean).join(": ");
    if (text) return text;
  }
  const inner = (Array.isArray(d.response) ? d.response[0] : d.response) as { message?: unknown } | undefined;
  for (const v of [d.error, inner?.message, d.message, d.detail, d.title]) if (typeof v === "string" && v.trim()) return v.trim();
  return undefined;
}

/** A short, readable error from a failed API response. */
export function apiError(r: ApiResponse) {
  const code = (r.data as { error?: { code?: number } } | null)?.error?.code;
  const message = (errorMessage(r.data) || "No details").slice(0, 300);
  return r.status ? `HTTP ${r.status}${code ? ` (${code})` : ""}: ${message}` : message;
}

/** Meta error codes that will fail the same way on every retry (bad number, rejected template, invalid values). */
const PERMANENT_ERRORS = new Set([100, 131008, 131009, 131021, 131026, 131030, 131047, 131049, 131051, 132000, 132005, 132007, 132012, 132015, 132016, 132018]);

async function post(payload: Record<string, unknown>): Promise<SendResult> {
  const cfg = whatsappConfig();
  if (!cfg) return { ok: false, code: "not_configured", error: "WhatsApp API is not configured (WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID)", retryable: true };

  let res: Response;
  try {
    res = await fetch(`${cfg.baseUrl}/${cfg.version}/${cfg.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...payload }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (e) {
    // The request may or may not have reached Meta; the status webhook settles it before any retry.
    return { ok: false, code: "network", error: e instanceof Error ? e.message : "Network error", retryable: true, uncertain: true };
  }

  const text = await res.text().catch(() => "");
  let data: unknown = text;
  try {
    data = JSON.parse(text);
  } catch {}
  const body = (data && typeof data === "object" ? data : {}) as { messages?: { id: string }[]; error?: { code?: number } };
  const messageId = body.messages?.[0]?.id;
  if (res.ok && messageId) return { ok: true, messageId };

  const code = body.error?.code;
  const error = errorMessage(data) || `HTTP ${res.status}`;
  return { ok: false, code: String(code ?? res.status), error: error.slice(0, 500), retryable: !(code && PERMANENT_ERRORS.has(code)) };
}

/** Sends an approved template. `ref` comes back in status webhooks as biz_opaque_callback_data. */
export function sendTemplate({ to, template, params, buttonParam, ref }: { to: string; template: string; params: Record<string, string>; buttonParam?: string | null; ref: string }) {
  const components: Record<string, unknown>[] = [];
  if (Object.keys(params).length) {
    // Positional templates take the values in the definition's order of first appearance, {{1}} first.
    const order = variableOrder(template);
    const parameters =
      templateParamFormat() === "positional" && order.length
        ? order.map((name) => ({ type: "text", text: params[name] ?? "" }))
        : Object.entries(params).map(([name, text]) => ({ type: "text", parameter_name: name, text }));
    components.push({ type: "body", parameters });
  }
  if (buttonParam) {
    components.push({ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: buttonParam }] });
  }
  return post({
    to,
    type: "template",
    biz_opaque_callback_data: ref,
    template: { name: currentTemplate(template), language: { code: TEMPLATE_LANGUAGE }, components },
  });
}

/** Free-form text. Only allowed within 24 hours of the customer's last message to us. */
export function sendText(to: string, body: string) {
  return post({ to, type: "text", text: { body, preview_url: false } });
}
