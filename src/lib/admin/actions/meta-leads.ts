"use server";

import { requireAdmin } from "@/lib/auth/dal";
import { checkMetaLeads, subscribePageToLeads, syncMetaLeads } from "@/lib/leads/meta-leads";

/* Admin → Settings → Meta lead ads, and Admin → Leads → Sync from Meta. Nothing here changes any ad. */

export async function checkMetaLeadAds() {
  await requireAdmin("admin");
  return checkMetaLeads();
}

export async function connectMetaLeadWebhook() {
  await requireAdmin("admin");
  return subscribePageToLeads();
}

/** Any team member may pull in recent Meta leads; each lead is saved once however often this runs. */
export async function syncMetaLeadsNow(days = 3) {
  await requireAdmin();
  const r = await syncMetaLeads({ days: Math.min(Math.max(Math.round(days) || 3, 1), 90) });
  if (!r.configured) return { ok: true, created: 0, message: "Meta lead ads are not set up yet, so there is nothing to sync. See Settings → Meta lead ads." };
  const created = r.created.length
    ? `${r.created.length} new lead${r.created.length === 1 ? "" : "s"} from Meta (${r.created.join(", ")})`
    : "No new leads from Meta";
  const scope = r.forms ? ` · checked ${r.checked} lead${r.checked === 1 ? "" : "s"} in ${r.forms} form${r.forms === 1 ? "" : "s"}` : "";
  return { ok: r.ok, created: r.created.length, message: `${created}${scope}${r.errors.length ? ` · ${r.errors.join(" · ")}` : ""}` };
}
