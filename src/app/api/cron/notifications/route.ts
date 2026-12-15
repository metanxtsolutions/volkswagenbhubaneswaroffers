import type { NextRequest } from "next/server";
import { pruneIvrEvents, syncIvrCalls } from "@/lib/ivr/sync";
import { metaLeadsConfig, syncMetaLeads } from "@/lib/leads/meta-leads";
import { dispatchDue, pruneEvents, recoverStale } from "@/lib/whatsapp/outbox";

/**
 * Retries WhatsApp messages that could not be sent, trims the webhook logs, fetches the last 3 days of Meta lead
 * ads in case a lead webhook never arrived, and pulls the last 2 days of IVR calls. Called daily by Vercel Cron (vercel.json), which sends
 * "Authorization: Bearer $CRON_SECRET" when CRON_SECRET is set.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const metaLeads = metaLeadsConfig() ? await syncMetaLeads({ days: 3 }) : null;
  if (metaLeads && !metaLeads.ok) console.error("[meta-leads] daily sync problems", metaLeads.errors);
  const ivr = await syncIvrCalls({ days: 2 });
  for (const r of ivr) if (!r.ok) console.error("[ivr] daily sync problem", r.line, r.error);
  const recovered = await recoverStale();
  const attempted = await dispatchDue(50);
  const pruned = (await pruneEvents()) + (await pruneIvrEvents());
  return Response.json({ recovered, attempted, pruned, metaLeads: metaLeads && { created: metaLeads.created.length, checked: metaLeads.checked, errors: metaLeads.errors.length },
    ivr: ivr.map((r) => ({ line: r.line, ok: r.ok, rows: r.rows, newCalls: r.newCalls, newLeads: r.newLeads.length })),
  });
}
