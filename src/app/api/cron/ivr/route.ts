import type { NextRequest } from "next/server";
import { syncIvrCalls } from "@/lib/ivr/sync";

/**
 * Pulls today's IVR calls (and yesterday's, across midnight). For an outside scheduler such as cron-job.org every
 * 5 minutes, when the IVR flow's live webhook isn't set up: Vercel's Hobby plan only runs its own cron once a day.
 * Send "Authorization: Bearer $CRON_SECRET".
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const results = await syncIvrCalls({ days: 2 });
  return Response.json(results.map((r) => ({ line: r.line, ok: r.ok, rows: r.rows, newCalls: r.newCalls, newLeads: r.newLeads, alerts: r.alerts, error: r.error })));
}
