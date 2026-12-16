import { STATUS_LABELS } from "@/lib/leads/status";

/**
 * "Rs 10.99 Lakh" style price. Truncates to two decimals, never rounds up, so Rs 10,99,900 reads Rs 10.99 Lakh
 * (rounding would show 11.00 Lakh, a price the buyer cannot get). Use rupees() from lib/maps.ts for the exact figure.
 */
export function formatLakh(rupees: number) {
  const trunc = (n: number) => (Math.floor(n * 100 + 1e-6) / 100).toFixed(2);
  const lakh = rupees / 100000;
  if (lakh >= 100) return `Rs ${trunc(lakh / 100)} Crore`;
  return `Rs ${trunc(lakh)} Lakh`;
}

export function formatDate(iso: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = {}) {
  if (!iso) return "";
  const d = typeof iso === "string" ? new Date(iso.length === 10 ? `${iso}T00:00:00+05:30` : iso) : iso;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata", ...opts }).format(d);
}

export function formatDateTime(iso: string | Date | null | undefined) {
  return formatDate(iso, { hour: "2-digit", minute: "2-digit" });
}

/** Normalises an Indian mobile number to 10 digits (returns null if invalid). */
export function normaliseIndianMobile(input: string) {
  const digits = input.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function telHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  return `tel:${digits.startsWith("+") || digits.length > 10 ? digits : `+91${digits}`}`;
}

export function whatsappHref(number: string, text: string) {
  const digits = number.replace(/\D/g, "");
  const intl = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

/** Categories shown on the site. Each has its own SEO page at /cars/category/[category]. */
export const CATEGORY_LABELS: Record<string, string> = {
  suv: "SUVs",
  sedan: "Sedans",
  performance: "Performance",
};

export const CATEGORY_SEO: Record<string, { title: string; description: string; h1: string; intro: string }> = {
  suv: {
    title: "Volkswagen SUVs in Bhubaneswar: Prices & Test Drives",
    description:
      "Compare the Volkswagen Taigun, Tayron R-Line and Tiguan R-Line in Bhubaneswar. See ex-showroom prices, request an on-road quote and book a test drive.",
    h1: "Volkswagen SUVs",
    intro:
      "From the 5-star Global NCAP rated Taigun to the seven-seat Tayron R-Line and the imported Tiguan R-Line, compare every Volkswagen SUV and book a test drive in Bhubaneswar.",
  },
  sedan: {
    title: "Volkswagen Virtus in Bhubaneswar: Price & Test Drive",
    description:
      "The Volkswagen Virtus in Bhubaneswar: 5-star Global NCAP rated, a 521 litre boot, and Chrome or Sport design lines. See the price and book a test drive.",
    h1: "Volkswagen sedans",
    intro:
      "The Virtus is Volkswagen's sedan for India: 5-star Global NCAP rated, with the largest boot in its class and a choice of Chrome or Sport design lines.",
  },
  performance: {
    title: "Volkswagen Golf GTI in Bhubaneswar: Price & Booking",
    description:
      "Book the Volkswagen Golf GTI in Bhubaneswar: 265 PS, 7-speed DSG, limited India allocation as a completely built unit. Check availability and price.",
    h1: "Volkswagen performance cars",
    intro:
      "The Golf GTI arrives in India in limited numbers as a completely built unit. Check allocation and price with our team before you book.",
  },
};

export const LEAD_TYPE_LABELS: Record<string, string> = {
  test_drive: "Test drive",
  vehicle_enquiry: "Vehicle enquiry",
  price_request: "Price request",
  callback: "Callback",
  service: "Service booking",
  offer: "Offer enquiry",
  ev_enquiry: "EV enquiry",
  contact: "Contact",
  finance: "Finance / car loan",
  exchange: "Exchange valuation",
  insurance: "Insurance",
  accessories: "Accessories",
  used_car: "Das WeltAuto (pre-owned)",
};

/** Status labels where sales or after-sales is not known; lib/leads/status.ts has each team's own (Delivered, Serviced). */
export const LEAD_STATUS_LABELS: Record<string, string> = STATUS_LABELS;

export const NOTIFICATION_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  sending: "Sending",
  retry: "Retrying",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
  failed: "Failed",
  skipped: "Skipped",
};

export const NOTIFICATION_AUDIENCE_LABELS: Record<string, string> = {
  customer: "Customer",
  sales: "Sales team",
  service: "Service team",
  location: "Showroom / workshop",
};

export const SKIP_REASON_LABELS: Record<string, string> = {
  repeat: "Repeat enquiry within 24 hours",
  daily_limit: "Daily limit for this number reached",
  opted_out: "Customer replied STOP",
  not_test_recipient: "Not a test number (only allowlisted numbers outside production)",
};
