/** Choices shared by the website's enquiry forms and the admin's lead page. Pure, so client components can use it. */
// Relative import: scripts and client components load this file.
import { BRAND } from "../brand";

/** The reference shown to a bot caught by the spam traps: looks like a success, is never saved. */
export const SPAM_TRAP_CODE = `${BRAND.leadPrefix}-RECEIVED`;

/** "Service requirement" on service bookings. */
export const SERVICE_TYPES = [
  "Periodic maintenance",
  "General repairs",
  "Genuine parts & accessories",
  "Service campaign check",
  "Other",
];

/** "Variant / fuel" suggestions on sales leads. Every current Volkswagen India model is a TSI petrol. */
export const FUEL_TYPES = ["Petrol, manual", "Petrol, automatic"];

/** Das WeltAuto (pre-owned) enquiries: buying a certified pre-owned car, or selling your car to the dealership. */
export const USED_CAR_INTENTS = [
  { value: "buy", label: "Buy a pre-owned car", serviceType: "Das WeltAuto: buy a pre-owned car" },
  { value: "sell", label: "Sell my car", serviceType: "Das WeltAuto: sell my car (valuation)" },
] as const;
export type UsedCarIntent = (typeof USED_CAR_INTENTS)[number]["value"];

export const isUsedCarIntent = (v: unknown): v is UsedCarIntent => USED_CAR_INTENTS.some((i) => i.value === v);

/** Budget bands for a pre-owned car, in Rs Lakh. */
export const USED_CAR_BUDGETS = ["Under Rs 5 Lakh", "Rs 5 to 8 Lakh", "Rs 8 to 12 Lakh", "Rs 12 to 20 Lakh", "Above Rs 20 Lakh"];

/** Model years offered for a car to sell: this year and the 19 before it, newest first. */
export function usedCarYears(now = new Date()) {
  const y = now.getFullYear();
  return Array.from({ length: 20 }, (_, i) => String(y - i));
}

export type UsedCarDetails = { intent?: string; carModel?: string; carYear?: string; budget?: string };

/**
 * What a Das WeltAuto enquiry is about, in the lead's existing columns: the intent goes in serviceType (so the team
 * can filter and export it), and the car details in one line at the top of the message.
 * Sell: "Car to sell: Honda City, 2019". Buy: "Budget: Rs 5 to 8 Lakh · Preferred model: Polo".
 */
export function usedCarSummary(d: UsedCarDetails): { serviceType: string | null; details: string | null } {
  const intent = USED_CAR_INTENTS.find((i) => i.value === d.intent);
  const model = d.carModel?.trim();
  let details: string | null = null;
  if (intent?.value === "sell") {
    const car = [model, d.carYear?.trim()].filter(Boolean).join(", ");
    details = car ? `Car to sell: ${car}` : null;
  } else if (intent?.value === "buy") {
    const parts = [d.budget?.trim() && `Budget: ${d.budget.trim()}`, model && `Preferred model: ${model}`].filter(Boolean);
    details = parts.length ? parts.join(" · ") : null;
  }
  return { serviceType: intent?.serviceType ?? null, details };
}

/** The message saved on a lead: the structured details line first, then what the visitor wrote. */
export function withDetails(details: string | null, message: string | undefined) {
  return [details, message?.trim()].filter(Boolean).join("\n").slice(0, 1000) || null;
}
