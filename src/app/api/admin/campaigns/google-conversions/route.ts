import { eq, sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { leads, type LeadEvent } from "@/db/schema";
import { googleConversionLeads } from "@/lib/admin/queries";
import { getAdminUser } from "@/lib/auth/dal";
import { getActiveTracking } from "@/lib/data/public";
import { GOOGLE_CONVERSION_PERIODS, googleConversionRows, googleConversionsCsv, reportedOutcomes, type ConversionOutcome } from "@/lib/leads/conversions";

/**
 * Admin → Campaigns → Google Ads conversions: a CSV of the qualified, booked and converted leads from Google Ads
 * clicks, in Google's offline conversion import format, for the team to upload in Google Ads. A POST from the admin
 * form (the session cookie is SameSite=Lax, so other sites can't trigger it), because it notes on each lead which
 * outcomes went into a file, for its Activity and for "only outcomes not downloaded before".
 */
export async function POST(request: NextRequest) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const fd = await request.formData();
  const days = GOOGLE_CONVERSION_PERIODS.find((d) => String(d) === fd.get("days")) ?? 30;
  const onlyNew = fd.get("onlyNew") === "1";
  const to = new Date();
  const from = new Date(to.getTime() - days * 864e5);
  const [tracking, candidates] = await Promise.all([getActiveTracking(), googleConversionLeads(from)]);
  const { rows } = googleConversionRows(candidates, tracking.outcomeConversions, { from, to, onlyNew });

  // Note the outcomes going into a file for the first time on each lead.
  const history = new Map(candidates.map((c) => [c.id, c.history]));
  const fresh = new Map<string, ConversionOutcome[]>();
  for (const r of rows) {
    if (reportedOutcomes(history.get(r.leadId) ?? [], "google_ads").has(r.outcome)) continue;
    fresh.set(r.leadId, [...(fresh.get(r.leadId) ?? []), r.outcome]);
  }
  if (fresh.size) {
    const at = new Date().toISOString();
    await db.transaction(async (tx) => {
      for (const [id, outcomes] of fresh) {
        const event: LeadEvent = {
          at,
          by: user.name,
          action: `Google Ads conversions file downloaded for upload: ${outcomes.map((o) => tracking.outcomeConversions[o].googleName).join(", ")}`,
          conversion: { platform: "google_ads", outcomes, result: "downloaded" },
        };
        await tx
          .update(leads)
          .set({ history: sql`${leads.history} || ${JSON.stringify([event])}::jsonb` })
          .where(eq(leads.id, id));
      }
    });
  }

  const stamp = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(to);
  return new NextResponse(googleConversionsCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="google-ads-conversions-${stamp}-${days}d.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
