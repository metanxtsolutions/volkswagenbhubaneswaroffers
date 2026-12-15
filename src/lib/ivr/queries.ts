import "server-only";
import { and, count, desc, eq, gte, ilike, lt, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { CALL_STATUSES, IVR_LINES, ivrCalls, leads, type CallStatus, type IvrLine } from "@/db/schema";
import { todayIST } from "@/lib/utils";

export const CALLS_PAGE_SIZE = 50;

export type CallFilters = { line?: IvrLine; status?: CallStatus; location?: string; q?: string; from?: string; to?: string; page: number };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const isDate = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

export function parseCallFilters(sp: Record<string, string | string[] | undefined>): CallFilters {
  const line = one(sp.line) as IvrLine | undefined;
  const status = one(sp.status) as CallStatus | undefined;
  return {
    line: line && IVR_LINES.includes(line) ? line : undefined,
    status: status && CALL_STATUSES.includes(status) ? status : undefined,
    location: one(sp.location)?.slice(0, 80),
    q: one(sp.q)?.slice(0, 80),
    from: isDate(one(sp.from)),
    to: isDate(one(sp.to)),
    page: Math.max(1, Number(one(sp.page)) || 1),
  };
}

/** Midnight India time on a yyyy-MM-dd date. */
const istMidnight = (d: string) => new Date(`${d}T00:00:00+05:30`);

function callWhere(f: Omit<CallFilters, "page">, { ignoreLine = false } = {}): SQL | undefined {
  const parts: (SQL | undefined)[] = [];
  if (f.line && !ignoreLine) parts.push(eq(ivrCalls.line, f.line));
  if (f.status) parts.push(eq(ivrCalls.status, f.status));
  if (f.location) parts.push(eq(ivrCalls.locationSlug, f.location));
  if (f.from) parts.push(gte(ivrCalls.startedAt, istMidnight(f.from)));
  if (f.to) parts.push(lt(ivrCalls.startedAt, new Date(istMidnight(f.to).getTime() + 86_400_000)));
  if (f.q) {
    const digits = f.q.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    parts.push(or(digits ? ilike(ivrCalls.callerPhone, `%${digits}%`) : undefined, ilike(leads.leadCode, `%${f.q}%`), ilike(leads.name, `%${f.q}%`)));
  }
  return parts.length ? and(...parts) : undefined;
}

export async function listCalls(f: CallFilters) {
  const where = callWhere(f);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({ call: ivrCalls, leadCode: leads.leadCode, leadName: leads.name, leadStatus: leads.status })
      .from(ivrCalls)
      .leftJoin(leads, eq(ivrCalls.leadId, leads.id))
      .where(where)
      .orderBy(desc(ivrCalls.startedAt))
      .limit(CALLS_PAGE_SIZE)
      .offset((f.page - 1) * CALLS_PAGE_SIZE),
    db.select({ total: count() }).from(ivrCalls).leftJoin(leads, eq(ivrCalls.leadId, leads.id)).where(where),
  ]);
  return { rows, total };
}

/** Every call matching the filters, newest first, for the Excel and CSV export. */
export function exportCalls(f: Omit<CallFilters, "page">, max = 50_000) {
  return db
    .select({ call: ivrCalls, leadCode: leads.leadCode, leadName: leads.name, leadStatus: leads.status })
    .from(ivrCalls)
    .leftJoin(leads, eq(ivrCalls.leadId, leads.id))
    .where(callWhere(f))
    .orderBy(desc(ivrCalls.startedAt))
    .limit(max);
}

/** Calls per line for the tabs, with every filter but the line. */
export async function callCounts(f: CallFilters): Promise<Record<IvrLine | "all", number>> {
  const rows = await db
    .select({ line: ivrCalls.line, n: count() })
    .from(ivrCalls)
    .leftJoin(leads, eq(ivrCalls.leadId, leads.id))
    .where(callWhere(f, { ignoreLine: true }))
    .groupBy(ivrCalls.line);
  const out = { all: 0, sales: 0, service: 0 };
  for (const r of rows) {
    out[r.line] = r.n;
    out.all += r.n;
  }
  return out;
}

/** Today's inbound calls by status, and missed calls over the last 7 days. */
export async function callStats() {
  const today = istMidnight(todayIST());
  const week = new Date(today.getTime() - 6 * 86_400_000);
  const [[t], [w]] = await Promise.all([
    db
      .select({
        total: count(),
        answered: sql<number>`count(*) filter (where ${ivrCalls.status} = 'answered')::int`,
        missed: sql<number>`count(*) filter (where ${ivrCalls.status} in ('missed', 'busy'))::int`,
      })
      .from(ivrCalls)
      .where(and(eq(ivrCalls.direction, "inbound"), gte(ivrCalls.startedAt, today))),
    db
      .select({ missed: sql<number>`count(*) filter (where ${ivrCalls.status} in ('missed', 'busy'))::int`, total: count() })
      .from(ivrCalls)
      .where(and(eq(ivrCalls.direction, "inbound"), gte(ivrCalls.startedAt, week))),
  ]);
  return { today: t, week: w };
}

const UNANSWERED = sql`${ivrCalls.status} in ('missed', 'busy')`;

/**
 * Admin dashboard: inbound calls today, over 7 and 30 days (per line), which option callers chose over 30 days, and
 * the latest unanswered calls. Click-to-calls are left out: they are the team calling, not customers.
 */
export async function callDashboard() {
  const today = istMidnight(todayIST());
  const week = new Date(today.getTime() - 6 * 86_400_000);
  const month = new Date(today.getTime() - 29 * 86_400_000);
  const inbound = eq(ivrCalls.direction, "inbound");
  // gte() rather than a bare ${date}: it sends the date through the column's type, as Postgres expects.
  const sinceToday = gte(ivrCalls.startedAt, today);
  const sinceWeek = gte(ivrCalls.startedAt, week);
  const [[totals], byOption, missed] = await Promise.all([
    db
      .select({
        today: sql<number>`count(*) filter (where ${sinceToday})::int`,
        todayAnswered: sql<number>`count(*) filter (where ${sinceToday} and ${ivrCalls.status} = 'answered')::int`,
        todayMissed: sql<number>`count(*) filter (where ${sinceToday} and ${UNANSWERED})::int`,
        week: sql<number>`count(*) filter (where ${sinceWeek})::int`,
        weekMissed: sql<number>`count(*) filter (where ${sinceWeek} and ${UNANSWERED})::int`,
        month: count(),
        monthAnswered: sql<number>`count(*) filter (where ${ivrCalls.status} = 'answered')::int`,
        monthSales: sql<number>`count(*) filter (where ${ivrCalls.line} = 'sales')::int`,
        monthService: sql<number>`count(*) filter (where ${ivrCalls.line} = 'service')::int`,
        monthCallers: sql<number>`count(distinct ${ivrCalls.callerPhone})::int`,
      })
      .from(ivrCalls)
      .where(and(inbound, gte(ivrCalls.startedAt, month))),
    db
      .select({ line: ivrCalls.line, location: ivrCalls.locationName, n: count() })
      .from(ivrCalls)
      .where(and(inbound, gte(ivrCalls.startedAt, month)))
      .groupBy(ivrCalls.line, ivrCalls.locationName)
      .orderBy(desc(count())),
    db
      .select({ call: ivrCalls, leadCode: leads.leadCode })
      .from(ivrCalls)
      .leftJoin(leads, eq(ivrCalls.leadId, leads.id))
      .where(and(inbound, UNANSWERED, gte(ivrCalls.startedAt, week)))
      .orderBy(desc(ivrCalls.startedAt))
      .limit(6),
  ]);
  return { totals, byOption, missed, since: { today, week, month } };
}

/** A lead's calls: those filed under it, and any other call from its number. */
export function callsForLead(lead: { id: string; phone: string }) {
  return db
    .select()
    .from(ivrCalls)
    .where(or(eq(ivrCalls.leadId, lead.id), eq(ivrCalls.callerPhone, lead.phone)))
    .orderBy(desc(ivrCalls.startedAt))
    .limit(50);
}
