import "server-only";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { contactOptOuts, leads, whatsappEvents, type LeadEvent } from "@/db/schema";
import { getSiteSettings, getWhatsAppSettings } from "@/lib/data/public";
import { leadRecipients, notifyCustomerReply } from "@/lib/leads/notify";
import { sendText } from "@/lib/whatsapp/meta";
import { fromWhatsAppNumber, toWhatsAppNumber } from "@/lib/whatsapp/templates";

const STOP_WORDS = new Set(["STOP", "STOP ALL", "UNSUBSCRIBE", "UNSUB", "OPT OUT", "OPTOUT", "CANCEL"]);
const START_WORDS = new Set(["START", "SUBSCRIBE", "UNSTOP"]);

export type InboundMessage = { from: string; id: string; text: string };

async function reply(phone: string, body: string, kind: "stop" | "start" | "pointer") {
  const result = await sendText(`91${phone}`, body);
  await db.insert(whatsappEvents).values({
    kind: "auto_reply",
    phone,
    messageId: result.ok ? result.messageId : null,
    status: result.ok ? kind : `failed:${result.code}`,
  });
}

/**
 * Handles a customer's message to the sending number: STOP / START, otherwise logs the reply on their latest lead.
 * Only a notification-only number (nobody reads it) also emails the team and points the customer to the team's chat.
 */
export async function handleInbound(msg: InboundMessage) {
  const phone = fromWhatsAppNumber(msg.from);
  // Meta can deliver the same webhook more than once.
  const [seen] = await db.select({ id: whatsappEvents.id }).from(whatsappEvents).where(and(eq(whatsappEvents.kind, "inbound"), eq(whatsappEvents.messageId, msg.id))).limit(1);
  if (seen) return;
  await db.insert(whatsappEvents).values({ kind: "inbound", messageId: msg.id, phone, payload: { text: msg.text.slice(0, 2000) } });

  const keyword = msg.text.trim().toUpperCase().replace(/[^A-Z ]/g, "").replace(/\s+/g, " ");
  const [site, wa] = await Promise.all([getSiteSettings(), getWhatsAppSettings()]);

  if (STOP_WORDS.has(keyword)) {
    await db
      .insert(contactOptOuts)
      .values({ phone, scope: "all", source: "STOP reply" })
      .onConflictDoUpdate({ target: contactOptOuts.phone, set: { scope: "all", source: "STOP reply", createdAt: new Date() } });
    await reply(phone, `You will no longer receive automatic WhatsApp messages from ${site.dealerName}. Reply START to receive them again.`, "stop");
    return;
  }
  if (START_WORDS.has(keyword)) {
    await db.delete(contactOptOuts).where(eq(contactOptOuts.phone, phone));
    await reply(phone, `You will again receive WhatsApp updates from ${site.dealerName} about your enquiries. Reply STOP at any time.`, "start");
    return;
  }

  // Staff replying to a lead alert: nothing to log against a customer.
  const team = new Set([...wa.salesRecipients, ...wa.serviceRecipients].map((n) => toWhatsAppNumber(n)?.slice(2)));
  if (team.has(phone)) return;

  const [lead] = await db.select().from(leads).where(eq(leads.phone, phone)).orderBy(desc(leads.createdAt)).limit(1);
  const text = msg.text.slice(0, 1000);
  if (lead) {
    const event: LeadEvent = { at: new Date().toISOString(), by: "Customer on WhatsApp", action: `Replied on WhatsApp: ${text}` };
    await db
      .update(leads)
      .set({ history: sql`${leads.history} || ${JSON.stringify([event])}::jsonb`, updatedAt: new Date() })
      .where(eq(leads.id, lead.id));
  }
  // On the team's own number the reply is already in front of them in their WhatsApp inbox.
  if (!wa.notificationOnlyNumber) return;
  await notifyCustomerReply({ lead: lead ?? null, phone, text }, leadRecipients(site.notifyEmails)).catch(() => false);

  // One pointer to the team per customer per day, so a conversation does not get the same reply every time.
  const [recent] = await db
    .select({ id: whatsappEvents.id })
    .from(whatsappEvents)
    .where(and(eq(whatsappEvents.kind, "auto_reply"), eq(whatsappEvents.phone, phone), gte(whatsappEvents.receivedAt, new Date(Date.now() - 864e5))))
    .limit(1);
  if (!recent) {
    await reply(
      phone,
      teamPointer(site),
      "pointer",
    );
  }
}

/** Where a reply to the automatic-updates number is sent: the sales and service teams' own WhatsApp and phones. */
function teamPointer(site: { whatsappNumber: string; serviceWhatsappNumber: string; salesPhone: string; servicePhone: string }) {
  const chat = (n: string) => `https://wa.me/${toWhatsAppNumber(n) ?? n}`;
  const service = site.serviceWhatsappNumber && site.serviceWhatsappNumber !== site.whatsappNumber ? site.serviceWhatsappNumber : "";
  const chats = service ? `${chat(site.whatsappNumber)} for sales or ${chat(service)} for service` : chat(site.whatsappNumber);
  const calls = site.servicePhone ? `${site.salesPhone} (sales) or ${site.servicePhone} (service)` : site.salesPhone;
  return `Thank you for your message. This number only sends automatic updates and is not monitored. To chat with our team, tap ${chats}, or call ${calls}.`;
}
