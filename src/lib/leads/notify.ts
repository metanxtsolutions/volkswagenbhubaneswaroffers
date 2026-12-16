import "server-only";
import { createHmac } from "node:crypto";
import type { Lead } from "@/db/schema";
import { LEAD_TYPE_LABELS, formatDateTime } from "@/lib/format";
import { AD_PLATFORM_LABELS, campaignDetails } from "@/lib/leads/campaign";
import { siteUrl } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

/** "Meta Ads · Instagram · ad set · ad" for leads from an ad, else empty. */
function adSummary(lead: Lead) {
  const d = campaignDetails({ ...(lead.lastTouch ?? {}), utm_source: lead.utmSource, utm_medium: lead.utmMedium, utm_term: lead.utmTerm, utm_content: lead.utmContent, gclid: lead.gclid, fbclid: lead.fbclid });
  return d.platform ? [AD_PLATFORM_LABELS[d.platform], d.publisher, d.adGroup, d.ad].filter(Boolean).join(" · ") : "";
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function rows(lead: Lead): [string, string][] {
  return (
    [
      ["Lead ID", lead.leadCode],
      ["Enquiry", LEAD_TYPE_LABELS[lead.enquiryType] ?? lead.enquiryType],
      ["Name", lead.name],
      ["Mobile", lead.phone],
      ["Email", lead.email ?? ""],
      ["Vehicle", lead.vehicleName ?? ""],
      ["Location", lead.locationName ?? ""],
      ["Preferred date", lead.preferredDate ?? ""],
      ["Preferred time", lead.preferredTime ?? ""],
      ["Registration no.", lead.registrationNumber ?? ""],
      [lead.enquiryType === "used_car" ? "Pre-owned" : "Service", lead.serviceType ?? ""],
      ["Message", lead.message ?? ""],
      ["Campaign", lead.campaignName ?? ""],
      ["Ad", adSummary(lead)],
      ["Source", [lead.utmSource, lead.utmMedium].filter(Boolean).join(" / ")],
      ["Page", lead.sourcePage ?? ""],
      ["Submitted", formatDateTime(lead.createdAt)],
    ] as [string, string][]
  ).filter(([, v]) => v);
}

/** Sender for every website email. Resend's onboarding address only delivers to the Resend account's own inbox. */
export const leadEmailFrom = () => process.env.LEAD_EMAIL_FROM || `${BRAND.name} Website <onboarding@resend.dev>`;

type EmailResult = { ok: true } | { ok: false; error: string };

async function deliverEmail({ to, subject, html, replyTo }: { to: string[]; subject: string; html: string; replyTo?: string | null }): Promise<EmailResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "RESEND_API_KEY is not set in the hosting environment." };
  if (to.length === 0) return { ok: false, error: "No recipients. Add an email under Lead notifications or set LEAD_NOTIFY_EMAILS." };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: leadEmailFrom(), to, subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) return { ok: true };
    const body = await res.text().catch(() => "");
    console.error("[leads] email failed", res.status, body);
    let detail = body.slice(0, 300);
    try {
      detail = (JSON.parse(body) as { message?: string }).message || detail;
    } catch {}
    return { ok: false, error: `Resend refused the email (HTTP ${res.status}): ${detail}` };
  } catch (e) {
    console.error("[leads] email failed", e);
    return { ok: false, error: "Could not reach Resend. Try again in a moment." };
  }
}

const postEmail = async (email: Parameters<typeof deliverEmail>[0]) => (await deliverEmail(email)).ok;

/** Admin → Settings "Send test email": goes the same way as a lead alert, so it proves the key, sender domain and recipients. */
export function sendTestEmail(recipients: string[]) {
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0A1C33">
    <h2 style="margin:0 0 12px">Website lead alerts are working</h2>
    <p>This is a test from Admin → Settings. New enquiries from the website will arrive at this address from <b>${escape(leadEmailFrom())}</b>.</p>
    <p>If this landed in spam, mark it as not spam so lead alerts reach the inbox.</p>
    <p><a href="${siteUrl("/admin/leads")}">Open leads in admin</a></p></div>`;
  return deliverEmail({ to: recipients, subject: "Test: website lead alerts", html });
}

function sendEmail(lead: Lead, recipients: string[]) {
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0A1C33">
    <h2 style="margin:0 0 12px">New ${escape(LEAD_TYPE_LABELS[lead.enquiryType] ?? "enquiry")}: ${escape(lead.name)}</h2>
    <table cellpadding="6" style="border-collapse:collapse">${rows(lead)
      .map(([k, v]) => `<tr><td style="color:#5B6778;border-bottom:1px solid #DFE4EC">${escape(k)}</td><td style="border-bottom:1px solid #DFE4EC"><b>${escape(v)}</b></td></tr>`)
      .join("")}</table>
    <p><a href="${siteUrl(`/admin/leads/${lead.id}`)}">Open in admin</a></p></div>`;
  return postEmail({
    to: recipients,
    subject: `[${lead.leadCode}] ${LEAD_TYPE_LABELS[lead.enquiryType] ?? "Enquiry"}: ${lead.name}${lead.vehicleName ? `, ${lead.vehicleName}` : ""}`,
    html,
    replyTo: lead.email,
  });
}

/** Lead alert email recipients: Admin → Settings plus LEAD_NOTIFY_EMAILS. */
export function leadRecipients(notifyEmails: string[]) {
  return [...notifyEmails, ...(process.env.LEAD_NOTIFY_EMAILS ?? "").split(",").map((s) => s.trim())].filter((e, i, a) => e && a.indexOf(e) === i);
}

/** Tells the team that a customer replied to an automatic WhatsApp message, which nobody reads on that number. */
export async function notifyCustomerReply({ lead, phone, text }: { lead: Lead | null; phone: string; text: string }, recipients: string[]) {
  const who = lead ? `${lead.name} (${lead.leadCode})` : `+91 ${phone}`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#0A1C33">
    <h2 style="margin:0 0 12px">WhatsApp reply from ${escape(who)}</h2>
    <p style="white-space:pre-line;border-left:3px solid #001E50;padding-left:12px">${escape(text)}</p>
    <p>Mobile: <b>+91 ${escape(phone)}</b>. Replies to the notification number are not monitored, so please call or message the customer.</p>
    ${lead ? `<p><a href="${siteUrl(`/admin/leads/${lead.id}`)}">Open the lead in admin</a></p>` : ""}</div>`;
  return postEmail({ to: recipients, subject: `WhatsApp reply: ${who}`, html });
}

async function sendWebhook(lead: Lead) {
  const url = process.env.LEAD_WEBHOOK_URL;
  if (!url) return false;
  const body = JSON.stringify({
    event: "lead.created",
    lead: { ...lead, ipHash: undefined, userAgent: undefined, adminUrl: siteUrl(`/admin/leads/${lead.id}`) },
  });
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.LEAD_WEBHOOK_SECRET) {
    headers["X-VWB-Signature"] = createHmac("sha256", process.env.LEAD_WEBHOOK_SECRET).update(body).digest("hex");
  }
  const res = await fetch(url, { method: "POST", headers, body });
  if (!res.ok) console.error("[leads] webhook failed", res.status);
  return res.ok;
}

/** Notifies the dealership team. Never throws: the lead is already saved. */
export async function notifyDealership(lead: Lead, recipients: string[]) {
  const results = await Promise.allSettled([sendEmail(lead, recipients), sendWebhook(lead)]);
  const delivered = results.some((r) => r.status === "fulfilled" && r.value);
  if (!delivered) {
    console.info(`[leads] ${lead.leadCode} saved. No email or webhook alert configured (set RESEND_API_KEY or LEAD_WEBHOOK_URL).`);
  }
  return delivered;
}
