import { timingSafeEqual } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { db } from "@/db";
import { IVR_LINES, ivrEvents, type IvrLine } from "@/db/schema";
import { parseIvrRecord } from "@/lib/ivr/parse";
import { processSavedCall, saveCall } from "@/lib/ivr/store";

/*
 * Live IVR calls from the IVR provider: a webhook step in the IVR flow calls this address for each call, so it reaches
 * the admin within seconds instead of at the next sync:
 *
 *   https://volkswagenbhubaneswaroffers.in/api/ivr/webhook?line=sales&token=<IVR_WEBHOOK_TOKEN>   (service IVR: line=service)
 *
 * Without IVR_WEBHOOK_TOKEN (no IVR set up yet) every request is refused and nothing is stored.
 *
 * GET or POST, with the call's fields in the query string, a JSON body or a form body, in whatever names the step
 * sends (see lib/ivr/parse.ts). The token may also come as "Authorization: Bearer <token>" or an "x-api-key" header.
 * Every request is logged in ivr_events (90 days), so a format the site doesn't recognise yet can be mapped. A call
 * seen here without a final status is completed by the call report sync.
 */

const RESERVED = new Set(["token", "line", "key"]);

function tokenOk(request: NextRequest) {
  const expected = process.env.IVR_WEBHOOK_TOKEN ?? "";
  if (!expected) return false;
  const given =
    request.nextUrl.searchParams.get("token") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    request.headers.get("x-api-key") ??
    "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function readBody(request: NextRequest): Promise<Record<string, unknown>> {
  if (request.method !== "POST") return {};
  const text = await request.text().catch(() => "");
  if (!text.trim()) return {};
  try {
    const json = JSON.parse(text);
    if (json && typeof json === "object") return Array.isArray(json) ? { items: json } : (json as Record<string, unknown>);
  } catch {}
  return Object.fromEntries(new URLSearchParams(text));
}

async function handle(request: NextRequest) {
  if (!tokenOk(request)) return new Response("Unauthorized", { status: 401 });
  const sp = request.nextUrl.searchParams;
  const line = sp.get("line") as IvrLine | null;
  if (!line || !IVR_LINES.includes(line)) return new Response("Add ?line=sales or ?line=service to the webhook address", { status: 400 });

  const query = Object.fromEntries([...sp.entries()].filter(([k]) => !RESERVED.has(k.toLowerCase())));
  const body = await readBody(request);
  const payload = { ...query, ...body };
  const receivedAt = new Date();
  const parsed = parseIvrRecord(payload);

  // Providers check the address when the step is saved, with no call: answer it without logging a call.
  if (!parsed) {
    if (Object.keys(payload).length) await db.insert(ivrEvents).values({ line, result: "unrecognised", payload });
    return new Response("OK", { headers: { "Content-Type": "text/plain" } });
  }

  after(async () => {
    try {
      const saved = await saveCall(line, parsed, "webhook", payload, receivedAt);
      await processSavedCall(saved);
      await db.insert(ivrEvents).values({ line, result: "saved", callId: saved.call.id, payload, receivedAt });
    } catch (e) {
      console.error("[ivr] webhook call not saved", e);
      await db.insert(ivrEvents).values({ line, result: `error: ${e instanceof Error ? e.message : "unknown"}`.slice(0, 300), payload, receivedAt }).catch(() => {});
    }
  });
  return new Response("OK", { headers: { "Content-Type": "text/plain" } });
}

export const GET = handle;
export const POST = handle;
