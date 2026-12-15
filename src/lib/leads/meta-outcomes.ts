import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { leads, type LeadEvent, type LeadStatus } from "@/db/schema";
import { isMetaLead, OUTCOME_LABELS, outcomesToReport, type OutcomeConversions } from "@/lib/leads/conversions";
import { sendOutcomesToMeta } from "@/lib/leads/meta-capi";

/**
 * Reports a lead's outcomes to Meta after its status was set to `status` in the admin. Runs after the admin's response
 * (in `after()`), so a slow or failing Meta never holds up the save. Each outcome is sent at most once per lead: reports
 * for the same lead take turns under a database lock, and each re-reads the lead's history to see what is already sent.
 * The result is written to the lead's history, so it shows in Activity. Never throws.
 */
export async function reportOutcomesToMeta(leadId: string, status: LeadStatus, pixelId: string, names: OutcomeConversions) {
  try {
    await db.transaction(async (tx) => {
      // Held until the transaction ends; a second report for this lead waits here, then finds the outcomes already sent.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`meta-outcomes:${leadId}`}))`);
      const [lead] = await tx.select().from(leads).where(eq(leads.id, leadId)).limit(1);
      if (!lead || !isMetaLead(lead)) return;
      const due = outcomesToReport(lead.history, status, "meta_ads")
        .filter((o) => names[o].metaEvent)
        .map((o) => ({ outcome: o, eventName: names[o].metaEvent, value: names[o].value }));
      if (!due.length) return;

      const at = new Date();
      const result = await sendOutcomesToMeta(lead, due, at, pixelId);
      if (!result) return;
      const what = due.map((d) => `${OUTCOME_LABELS[d.outcome].label} (${d.eventName})`).join(", ");
      const action = !result.ok
        ? `Meta Conversions API: ${what} not sent${result.error ? ` (${result.error})` : ""}. Add a note to the lead to try again.`
        : result.test
          ? `Meta Conversions API test events: ${what} sent. Test events don't count for ads; after removing META_CAPI_TEST_EVENT_CODE, add a note to the lead to send them for real.`
          : `Meta Conversions API: ${what} sent`;
      const event: LeadEvent = {
        at: at.toISOString(),
        by: "Meta Conversions API",
        action,
        conversion: { platform: "meta_ads", outcomes: due.map((d) => d.outcome), result: !result.ok ? "failed" : result.test ? "test" : "sent" },
      };
      await tx
        .update(leads)
        .set({ history: sql`${leads.history} || ${JSON.stringify([event])}::jsonb` })
        .where(eq(leads.id, leadId));
    });
  } catch (e) {
    console.error("[meta-capi] outcome report failed", leadId, e instanceof Error ? e.message : e);
  }
}
