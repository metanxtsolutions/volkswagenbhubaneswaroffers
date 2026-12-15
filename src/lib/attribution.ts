/**
 * Visitor attribution: the marketing "touches" (ad clicks, tagged links, other websites) that brought a visitor to the
 * site, kept in the browser for 90 days of inactivity and sent with every enquiry. Pure functions, shared by the
 * browser (tracking.ts) and the server (lead actions), so both read the same shape.
 */

/** Query parameters recorded from ad and campaign links. See docs/utm-guide.md for what each platform sends. */
export const TOUCH_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_id", // campaign ID: Google {campaignid}, Meta {{campaign.id}}
  "utm_term", // Google keyword, Meta ad set name
  "utm_content", // Google ad ID, Meta ad name
  "gclid", // Google Ads auto-tagging
  "gbraid", // Google Ads, iOS app-to-web
  "wbraid", // Google Ads, iOS web-to-web
  "gad_source", // added by Google Ads to ad clicks
  "gad_campaignid", // added by Google Ads to ad clicks
  "fbclid", // added by Facebook and Instagram to outbound links, paid and organic
  "ad_group", // Google {adgroupid}, Meta {{adset.id}}
  "ad_id", // Meta {{ad.id}}
  "placement", // Meta {{placement}}, Google {placement} (Display/YouTube site)
  "network", // Google {network}
  "device", // Google {device}
  "match_type", // Google {matchtype}
] as const;

const TOUCH_KEYS = [...TOUCH_PARAMS, "referrer", "landing_page", "at"] as const;
export type TouchKey = (typeof TOUCH_KEYS)[number];
export type Touch = Partial<Record<TouchKey, string>>;

export type VisitorAttribution = {
  v: 2;
  first: Touch;
  last: Touch;
  /** Every distinct touch, oldest first, at most MAX_TOUCHES. */
  touches: Touch[];
  /** Visits (sessions 30+ minutes apart) since the first touch. */
  visits: number;
  /** Last time the visitor was on the site (ms). */
  seen: number;
};

/** Attribution is dropped after this many days without a visit. Car purchases are researched over weeks. */
export const ATTRIBUTION_WINDOW_DAYS = 90;
const WINDOW_MS = ATTRIBUTION_WINDOW_DAYS * 864e5;
const SESSION_GAP_MS = 30 * 60_000;
export const MAX_TOUCHES = 10;

const clip = (v: unknown, max: number) => (typeof v === "string" && v ? v.slice(0, max) : undefined);

/** Keeps only known keys with string values, clipped. Everything from the browser is untrusted. */
export function cleanTouch(raw: unknown): Touch | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const out: Touch = {};
  for (const k of TOUCH_KEYS) {
    const v = clip(o[k], k === "referrer" || k === "landing_page" ? 300 : 200);
    if (v) out[k] = v;
  }
  return Object.keys(out).length ? out : null;
}

const hostOf = (url: string | undefined) => {
  if (!url) return "";
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
};

/** Same source as far as reporting is concerned: a page reload or a second click on the same link. */
function sameSource(a: Touch, b: Touch) {
  return TOUCH_PARAMS.every((k) => (a[k] ?? "") === (b[k] ?? "")) && hostOf(a.referrer) === hostOf(b.referrer);
}

/** Reads what the browser stored, upgrading the first version ({ first, last, ts }). Null when missing or expired. */
export function readStored(raw: unknown, now: number): VisitorAttribution | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const first = cleanTouch(o.first);
  const last = cleanTouch(o.last) ?? first;
  if (!first || !last) return null;
  const seen = typeof o.seen === "number" ? o.seen : typeof o.ts === "number" ? o.ts : 0;
  if (!seen || now - seen > WINDOW_MS) return null;
  const touches = Array.isArray(o.touches)
    ? o.touches.map(cleanTouch).filter((t): t is Touch => t !== null).slice(-MAX_TOUCHES)
    : sameSource(first, last)
      ? [first]
      : [first, last];
  const visits = typeof o.visits === "number" && Number.isFinite(o.visits) ? Math.min(Math.max(1, Math.floor(o.visits)), 10_000) : 1;
  return { v: 2, first, last, touches: touches.length ? touches : [first], visits, seen };
}

/**
 * The stored attribution after a page load at `href` with `referrer`.
 * A new touch is an arrival with campaign parameters or from another website. Direct visits (typed URL, bookmark,
 * internal links) only count as visits: they never replace the touch that brought the visitor ("last non-direct click").
 */
export function updateAttribution(prev: unknown, href: string, referrer: string, now: number): VisitorAttribution {
  const url = new URL(href);
  const found: Touch = {};
  for (const p of TOUCH_PARAMS) {
    const v = clip(url.searchParams.get(p), 200);
    if (v) found[p] = v;
  }
  const refHost = hostOf(referrer);
  const external = refHost && refHost !== url.hostname.toLowerCase().replace(/^www\./, "") ? clip(referrer, 300) : undefined;
  const touch: Touch = { ...found, ...(external ? { referrer: external } : {}), landing_page: clip(url.pathname + url.search, 300), at: new Date(now).toISOString() };
  const isTouch = Object.keys(found).length > 0 || Boolean(external);

  const state = readStored(prev, now);
  if (!state) return { v: 2, first: touch, last: touch, touches: [touch], visits: 1, seen: now };

  const newVisit = now - state.seen > SESSION_GAP_MS;
  const visits = state.visits + (newVisit ? 1 : 0);
  if (!isTouch) return { ...state, visits, seen: now };

  const lastAt = Date.parse(state.last.at ?? "") || state.seen;
  const repeat = sameSource(touch, state.last) && now - lastAt < SESSION_GAP_MS;
  if (repeat) return { ...state, visits, seen: now };
  return { ...state, last: touch, touches: [...state.touches, touch].slice(-MAX_TOUCHES), visits, seen: now };
}

/** Largest attribution payload a form sends; the server ignores anything longer. */
export const MAX_SUBMITTED_CHARS = 16_000;

/** Drops the oldest touches after the first until the stored JSON fits MAX_SUBMITTED_CHARS. */
export function compactAttribution(json: string) {
  if (json.length <= MAX_SUBMITTED_CHARS) return json;
  try {
    const state = JSON.parse(json) as VisitorAttribution;
    if (!Array.isArray(state.touches)) return "";
    while (state.touches.length > 2 && JSON.stringify(state).length > MAX_SUBMITTED_CHARS) state.touches.splice(1, 1);
    const out = JSON.stringify(state);
    return out.length <= MAX_SUBMITTED_CHARS ? out : JSON.stringify({ ...state, touches: [state.first, state.last] });
  } catch {
    return "";
  }
}

/** Parses the attribution JSON a form sends. Never throws; unknown or malformed input gives empty attribution. */
export function parseSubmittedAttribution(raw: string | undefined | null) {
  const empty = { first: null as Touch | null, last: {} as Touch, touches: [] as Touch[], visits: 0 };
  if (!raw) return empty;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return empty;
  }
  // The submitted state was saved by the browser moments ago, so expiry is checked against its own clock.
  const seen = parsed && typeof parsed === "object" ? Number((parsed as { seen?: unknown; ts?: unknown }).seen ?? (parsed as { ts?: unknown }).ts) : NaN;
  const state = readStored(parsed, Number.isFinite(seen) ? seen : 0);
  if (!state) return empty;
  return { first: state.first, last: state.last, touches: state.touches, visits: state.visits };
}
