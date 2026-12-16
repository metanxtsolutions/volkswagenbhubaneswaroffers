import { todayIST } from "@/lib/utils";

/* Date ranges for the IVR call report, which the provider filters by whole days in India time (yyyy-MM-dd). */

const DAY_MS = 86_400_000;

/** A backfill reaches back a year at most. */
export const SYNC_MAX_DAYS = 366;

/** Midday India time on a yyyy-MM-dd day: safely inside that day whatever the server's time zone. */
export const istNoon = (day: string) => new Date(`${day}T12:00:00+05:30`);

/** The start of a sync covering the last `days` days, today included. */
export const daysAgo = (days: number, now = new Date()) => new Date(now.getTime() - Math.max(0, days - 1) * DAY_MS);

/** A backfill's first day (yyyy-MM-dd, India time) as a moment, clamped to today and to a year back. */
export function syncStart(from: string, now = new Date()) {
  const earliest = new Date(`${todayIST(daysAgo(SYNC_MAX_DAYS, now))}T00:00:00+05:30`).getTime();
  const day = /^\d{4}-\d{2}-\d{2}$/.test(from) ? new Date(`${from}T00:00:00+05:30`).getTime() : NaN;
  return new Date(Math.min(Math.max(Number.isNaN(day) ? now.getTime() : day, earliest), now.getTime()));
}

/** Splits from…to into back-to-back day ranges of at most `chunkDays` days, oldest first. Both ends inclusive. */
export function reportChunks(from: Date, to: Date, chunkDays = 31): [string, string][] {
  const last = todayIST(to);
  const chunks: [string, string][] = [];
  for (let day = todayIST(from); day <= last; ) {
    const candidate = todayIST(new Date(istNoon(day).getTime() + (Math.max(1, chunkDays) - 1) * DAY_MS));
    const end = candidate < last ? candidate : last;
    chunks.push([day, end]);
    day = todayIST(new Date(istNoon(end).getTime() + DAY_MS));
  }
  return chunks;
}
