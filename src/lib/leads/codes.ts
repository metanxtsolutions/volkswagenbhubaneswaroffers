import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { leadCounters, leads, type LeadType } from "@/db/schema";
import { formatLeadCode, leadCodePeriod, leadCounterKey } from "./code-format";
import { leadSegment } from "./segment";

/**
 * Next lead ID for an enquiry: VWB-S-YYMM-NNNN for sales, VWB-AS-YYMM-NNNN for after-sales (lib/leads/code-format.ts),
 * each with its own monthly counter. Shared by website enquiries, Meta lead ads and IVR calls.
 *
 * `at` is when the lead is dated, normally now. A lead filed late in an earlier month (an IVR call backfilled from
 * October) is numbered in that month, after the highest ID that month already has, so no ID is ever reused.
 */
export async function nextLeadCode(type: LeadType, at = new Date()) {
  const segment = leadSegment(type);
  const period = leadCodePeriod(at);
  const prefix = formatLeadCode(segment, period, 0).slice(0, -4); // "VWB-S-2610-"
  const floor =
    period === leadCodePeriod(new Date())
      ? sql`0`
      : sql`(select coalesce(max(substr(${leads.leadCode}, ${prefix.length + 1})::int), 0) from ${leads} where ${leads.leadCode} like ${`${prefix}%`} and substr(${leads.leadCode}, ${prefix.length + 1}) ~ '^[0-9]+$')`;
  const [row] = await db
    .insert(leadCounters)
    .values({ period: leadCounterKey(segment, period), value: sql`${floor} + 1` })
    .onConflictDoUpdate({ target: leadCounters.period, set: { value: sql`greatest(${leadCounters.value}, ${floor}) + 1` } })
    .returning({ value: leadCounters.value });
  return formatLeadCode(segment, period, row.value);
}
