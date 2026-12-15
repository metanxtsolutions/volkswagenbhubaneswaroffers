import { asc, eq, inArray, like, sql } from "drizzle-orm";
import type { createClient } from "./db-client";
import { leadCounters, leads } from "../src/db/schema";
import { LEGACY_LEAD_CODE, leadCounterKey, parseLeadCode, planLegacyLeadCodes } from "../src/lib/leads/code-format";
import { leadSegment } from "../src/lib/leads/segment";

type Db = ReturnType<typeof createClient>["db"];
type Move = { id: string; from: string; to: string };

/**
 * Gives a month's leads gap-free IDs (OSL-YYMM-0001, 0002, …) in the order they arrived, and continues the
 * counter after the last one. Each renumbered lead records its old ID in its activity log.
 */
export async function renumberLeads(db: Db, period: string): Promise<Move[]> {
  const prefix = `OSL-${period}-`;
  const moves = await db.transaction(async (tx) => {
    // Hold the counter row so no new enquiry takes a number until this commits.
    await tx.insert(leadCounters).values({ period, value: 0 }).onConflictDoNothing();
    await tx.execute(sql`select value from lead_counters where period = ${period} for update`);

    const rows = await tx
      .select({ id: leads.id, code: leads.leadCode })
      .from(leads)
      .where(like(leads.leadCode, `${prefix}%`))
      .orderBy(asc(leads.createdAt), asc(leads.leadCode));
    const moves = rows.map((r, i) => ({ id: r.id, from: r.code, to: `${prefix}${String(i + 1).padStart(4, "0")}` })).filter((m) => m.from !== m.to);

    // Two passes, so no new ID is still held by another lead when it is assigned.
    for (const m of moves) await tx.update(leads).set({ leadCode: `TMP-${m.id}` }).where(eq(leads.id, m.id));
    const at = new Date().toISOString();
    for (const m of moves) {
      const event = JSON.stringify([{ at, by: "system", action: `Lead ID changed from ${m.from} to ${m.to}` }]);
      await tx
        .update(leads)
        .set({ leadCode: m.to, history: sql`${leads.history} || ${event}::jsonb`, updatedAt: new Date() })
        .where(eq(leads.id, m.id));
    }
    await tx.update(leadCounters).set({ value: rows.length }).where(eq(leadCounters.period, period));
    return moves;
  });

  // An enquiry that took its number just before the lock may be saved just after it: keep the counter past it.
  await db.execute(sql`
    update lead_counters set value = greatest(value, coalesce((
      select max(substring(lead_code from ${prefix.length + 1})::int) from leads where lead_code like ${`${prefix}%`}
    ), 0))
    where period = ${period}`);
  return moves;
}

/**
 * November 2026 started with test enquiries, deleted on 13 Nov. The remaining leads move up to start at
 * OSL-2611-0001. This runs only while the first real lead (Sourav Haldar) still has its original ID
 * OSL-2611-0006, so it happens once and never renumbers again.
 */
export async function renumberNovember2026(db: Db): Promise<Move[]> {
  const [first] = await db.select({ code: leads.leadCode }).from(leads).where(eq(leads.id, "dcf0a6ee-e0f1-4999-ad1b-dea4dbd928e3"));
  if (first?.code !== "OSL-2611-0006") return [];
  return renumberLeads(db, "2611");
}

/**
 * Moves every lead still on an old OSL-YYMM-NNNN ID to the sales / after-sales series (OSL-S-… / OSL-AS-…), in the
 * order they arrived, after the numbers already issued, so no ID is ever reused (src/lib/leads/code-format.ts).
 * Each lead's activity log records its old ID, which the admin search still finds. Runs on every deploy and does
 * nothing once no old IDs are left.
 */
export async function convertLegacyLeadCodes(db: Db): Promise<Move[]> {
  return db.transaction(async (tx) => {
    const rows = await tx
      .select({ id: leads.id, code: leads.leadCode, type: leads.enquiryType })
      .from(leads)
      .where(sql`${leads.leadCode} ~ '^OSL-[0-9]{4}-[0-9]{4}$'`)
      .orderBy(asc(leads.createdAt), asc(leads.leadCode));
    if (!rows.length) return [];

    // Hold the counters involved, so no new enquiry takes a number until this commits.
    const keys = [...new Set(rows.map((r) => leadCounterKey(leadSegment(r.type), LEGACY_LEAD_CODE.exec(r.code)![1])))];
    await tx.insert(leadCounters).values(keys.map((period) => ({ period, value: 0 }))).onConflictDoNothing();
    const counters = await tx.select().from(leadCounters).where(inArray(leadCounters.period, keys)).for("update");
    const taken = new Map(counters.map((c) => [c.period, c.value]));
    // Never below an ID already issued, should a counter ever lag behind.
    const issued = await tx.select({ code: leads.leadCode }).from(leads).where(sql`${leads.leadCode} ~ '^OSL-(S|AS)-[0-9]{4}-'`);
    for (const { code } of issued) {
      const p = parseLeadCode(code);
      if (p && keys.includes(p.key)) taken.set(p.key, Math.max(taken.get(p.key) ?? 0, p.n));
    }

    const plan = planLegacyLeadCodes(rows, taken);
    const at = new Date().toISOString();
    for (const m of plan.moves) {
      const event = JSON.stringify([{ at, by: "system", action: `Lead ID changed from ${m.from} to ${m.to}` }]);
      await tx
        .update(leads)
        .set({ leadCode: m.to, history: sql`${leads.history} || ${event}::jsonb`, updatedAt: new Date() })
        .where(eq(leads.id, m.id));
    }
    for (const [period, value] of plan.counters) await tx.update(leadCounters).set({ value }).where(eq(leadCounters.period, period));
    return plan.moves;
  });
}
