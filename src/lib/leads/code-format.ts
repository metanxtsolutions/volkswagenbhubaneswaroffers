/**
 * Lead IDs: VWB-S-YYMM-NNNN for sales leads and VWB-AS-YYMM-NNNN for after-sales leads, each numbered from 0001
 * every month (India time), so the team can tell a showroom enquiry from a workshop one by its ID alone.
 * The legacy single-series format (PREFIX-YYMM-NNNN) is still parsed so scripts/renumber-leads.ts keeps working.
 */
import type { LeadType } from "@/db/schema";
import { leadSegment, type LeadSegment } from "./segment";
import { BRAND } from "../brand";

const PREFIX = BRAND.leadPrefix;

export const LEAD_CODE_SERIES: Record<LeadSegment, string> = { sales: "S", after_sales: "AS" };

/** "2611" for November 2026 in India. */
export function leadCodePeriod(at: Date) {
  const parts = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", year: "2-digit", month: "2-digit" }).formatToParts(at);
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}${part("month")}`;
}

/** The lead_counters row a segment's month counts in: "S-2611", "AS-2611". */
export function leadCounterKey(segment: LeadSegment, period: string) {
  return `${LEAD_CODE_SERIES[segment]}-${period}`;
}

export function formatLeadCode(segment: LeadSegment, period: string, n: number) {
  return `${PREFIX}-${LEAD_CODE_SERIES[segment]}-${period}-${String(n).padStart(4, "0")}`;
}

/** The ID format used before the sales / after-sales series: VWB-2611-0007. Captures the month. */
export const LEGACY_LEAD_CODE = new RegExp(`^${PREFIX}-(\\d{4})-\\d{4}$`);

/** The counter key and number of a sales / after-sales ID ("VWB-AS-2611-0003" → "AS-2611", 3), or null. */
export function parseLeadCode(code: string) {
  const m = new RegExp(`^${PREFIX}-(S|AS)-(\\d{4})-(\\d{4,})$`).exec(code);
  return m ? { key: `${m[1]}-${m[2]}`, n: Number(m[3]) } : null;
}

export type LegacyLead = { id: string; code: string; type: LeadType };
export type LeadCodeMove = { id: string; from: string; to: string };

/**
 * New IDs for leads still on the old format, given in the order they arrived. Each takes the next free number in
 * its segment and month after `taken` (the counter, or the highest ID already issued if that is higher), so no ID
 * that was ever sent to a customer or the team is given to a different lead. Returns the moves and the new
 * counter values.
 */
export function planLegacyLeadCodes(rows: LegacyLead[], taken: Map<string, number>) {
  const next = new Map(taken);
  const moves: LeadCodeMove[] = [];
  for (const r of rows) {
    const period = LEGACY_LEAD_CODE.exec(r.code)?.[1];
    if (!period) continue;
    const segment = leadSegment(r.type);
    const key = leadCounterKey(segment, period);
    const n = (next.get(key) ?? 0) + 1;
    next.set(key, n);
    moves.push({ id: r.id, from: r.code, to: formatLeadCode(segment, period, n) });
  }
  return { moves, counters: next };
}
