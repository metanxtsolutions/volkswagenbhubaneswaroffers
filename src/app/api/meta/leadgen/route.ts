import { after, type NextRequest } from "next/server";
import { leadgenIds, type LeadgenBody } from "@/lib/leads/meta-lead-map";
import { importMetaLeadById, metaLeadsConfig } from "@/lib/leads/meta-leads";
import { verifyMetaSignature } from "@/lib/whatsapp/signature";

/*
 * Meta lead ads webhook: the Meta app's Page webhook, field "leadgen", calls this within seconds of each instant-form
 * lead. GET answers Meta's verification check (META_WEBHOOK_VERIFY_TOKEN); POST must carry a valid
 * X-Hub-Signature-256 from the app (META_APP_SECRET). The lead itself is fetched from the Graph API and saved after
 * the response, so Meta always gets its 200 quickly; the daily sync picks up anything that fails here.
 */

export function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const token = process.env.META_WEBHOOK_VERIFY_TOKEN;
  if (token && sp.get("hub.mode") === "subscribe" && sp.get("hub.verify_token") === token) {
    return new Response(sp.get("hub.challenge") ?? "", { headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!verifyMetaSignature(raw, request.headers.get("x-hub-signature-256"), process.env.META_APP_SECRET ?? "")) {
    return new Response("Unauthorized", { status: 401 });
  }
  let body: LeadgenBody;
  try {
    body = JSON.parse(raw) as LeadgenBody;
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const ids = leadgenIds(body, metaLeadsConfig()?.pageId ?? process.env.META_LEADS_PAGE_ID);
  if (ids.length) {
    after(async () => {
      for (const id of ids) {
        const r = await importMetaLeadById(id);
        if (!r.ok) console.error("[meta-leads] webhook lead not saved", id, r.error);
      }
    });
  }
  return new Response("OK");
}
