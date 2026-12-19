"use client";

import { track as vercelTrack } from "@vercel/analytics";
import { compactAttribution, updateAttribution } from "@/lib/attribution";

type Dict = Record<string, unknown>;
type TrackingWindow = Window & {
  dataLayer?: Dict[];
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
  __VWB_TRACKING__?: { googleAdsId?: string; googleAdsLabels?: Record<string, string> };
};

const w = () => (typeof window === "undefined" ? null : (window as TrackingWindow));

export function trackEvent(event: string, params: Dict = {}) {
  const win = w();
  if (!win) return;
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({ event, ...params });
  win.gtag?.("event", event, params);
}

/** Fires GA4 generate_lead, Meta Pixel Lead and the Google Ads conversion for the enquiry type. */
export function trackLead(enquiryType: string, details: { leadCode: string; vehicle?: string; page?: string }) {
  const win = w();
  if (!win) return;
  const params = { lead_type: enquiryType, lead_id: details.leadCode, vehicle: details.vehicle, page: details.page };
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({ event: "generate_lead", ...params });
  // Vercel Web Analytics custom event (recorded on plans that include custom events). No personal data: type and model only.
  vercelTrack("Lead", { type: enquiryType, vehicle: details.vehicle ?? null });
  win.gtag?.("event", "generate_lead", { ...params, currency: "INR", value: 1 });
  // The server sends the same events through the Conversions API with this event ID, so Meta counts the lead once.
  const meta = { eventID: details.leadCode };
  win.fbq?.("track", "Lead", { content_name: details.vehicle ?? enquiryType, content_category: enquiryType }, meta);
  if (enquiryType === "test_drive") win.fbq?.("track", "Schedule", {}, meta);

  const cfg = win.__VWB_TRACKING__;
  const label = cfg?.googleAdsLabels?.[enquiryType] || cfg?.googleAdsLabels?.default;
  if (cfg?.googleAdsId && label) {
    win.gtag?.("event", "conversion", { send_to: `${cfg.googleAdsId}/${label}`, transaction_id: details.leadCode });
  }
}

/** Links that lead to an enquiry: booking pages and the in-page form anchors. */
const CTA_HREF = /^\/(test-drive|contact|service#book|offers#|used-cars#)|#(enquire|test-drive|price|callback|book|used-car)$/;

/** Where on the page a click happened: an explicit data-cta-location, else header, footer or the enclosing section. */
function clickLocation(el: Element) {
  const marked = el.closest<HTMLElement>("[data-cta-location]");
  if (marked?.dataset.ctaLocation) return marked.dataset.ctaLocation;
  if (el.closest("header")) return "header";
  if (el.closest("footer")) return "footer";
  return el.closest("section[id]")?.id || el.closest("section[aria-label]")?.getAttribute("aria-label") || "main";
}

/**
 * One delegated listener for the whole site: phone_click, whatsapp_click and directions_click for those links,
 * and cta_click for anything marked data-cta or linking to an enquiry.
 */
export function trackClicks(e: MouseEvent) {
  const el = (e.target as Element | null)?.closest("a, [data-cta]");
  if (!el) return;
  const href = el.getAttribute("href") ?? "";
  const params = { page: window.location.pathname, cta_location: clickLocation(el) };
  if (href.startsWith("tel:")) return trackEvent("phone_click", params);
  if (/wa\.me|api\.whatsapp\.com/.test(href)) return trackEvent("whatsapp_click", params);
  if (/google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps/.test(href)) return trackEvent("directions_click", { ...params, link_url: href });
  const cta = el.getAttribute("data-cta");
  if (cta || CTA_HREF.test(href)) {
    trackEvent("cta_click", { ...params, cta: cta || (el.textContent ?? "").trim().slice(0, 60), link_url: href });
  }
}

const ATTR_KEY = "vwb_attr";

/**
 * Records how the visitor arrived (ad click, tagged link or another website) on every page load. The visitor's first
 * and latest touches and their journey are kept for 90 days without a visit and sent with each enquiry.
 */
export function captureAttribution() {
  const win = w();
  if (!win) return;
  try {
    const stored = JSON.parse(win.localStorage.getItem(ATTR_KEY) || "null") as unknown;
    const next = updateAttribution(stored, win.location.href, document.referrer, Date.now());
    win.localStorage.setItem(ATTR_KEY, JSON.stringify(next));
  } catch {
    /* storage may be unavailable (private mode) */
  }
}

/** The stored attribution as sent with a form, trimmed to a size the server accepts. */
export function readAttribution(): string {
  const win = w();
  if (!win) return "";
  try {
    return compactAttribution(win.localStorage.getItem(ATTR_KEY) || "");
  } catch {
    return "";
  }
}
