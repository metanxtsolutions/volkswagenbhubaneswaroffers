import "server-only";
import { and, asc, eq, gte, inArray, isNull, lt, lte, ne, sql, type AnyColumn } from "drizzle-orm";
import { db } from "@/db";
import {
  contactOptOuts,
  leadNotifications,
  leads,
  whatsappEvents,
  type Lead,
  type NotificationAudience,
  type NotificationStatus,
} from "@/db/schema";
import type { WhatsAppSettings } from "@/lib/settings-types";
import { sendTemplate, whatsappConfig } from "@/lib/whatsapp/meta";
import { customerMessage, fromWhatsAppNumber, teamMessage, toWhatsAppNumber } from "@/lib/whatsapp/templates";
import { alertTeam } from "@/lib/leads/segment";

/*
 * Outbox for WhatsApp messages. Rows are written in the same transaction as the lead, so nothing is sent for a lead
 * that was not saved, and a WhatsApp outage never loses a lead: unsent rows are retried by the next lead, the next
 * status webhook and the cron job. Each row is claimed atomically before sending, so it goes out at most once.
 */

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const BACKOFF_MINUTES = [1, 5, 15, 60, 240]; // wait after attempts 1–5
const MAX_ATTEMPTS = BACKOFF_MINUTES.length + 1;
const UNCERTAIN_WAIT_MINUTES = 10; // time for Meta's status webhook to confirm a timed-out send
const EXPIRE_HOURS = 24; // a "we received your request" message is pointless a day later
const CUSTOMER_DAILY_CAP = 3; // confirmations per mobile per 24 hours

const DAY_MS = 864e5;
const minutesFromNow = (m: number) => new Date(Date.now() + m * 60_000);

/**
 * Queues the customer confirmation and team alerts for a new lead. Call inside the lead's insert transaction.
 * Queues nothing while WhatsApp is switched off in Admin → Settings or the API is not configured (no
 * WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID): the lead saves as normal and shows no failed messages.
 * "Send WhatsApp messages" on the lead page queues them later, once WhatsApp is set up.
 */
export async function queueLeadNotifications(tx: Tx, lead: Lead, wa: WhatsAppSettings, locationWhatsapp?: string | null) {
  if (!wa.enabled || !whatsappConfig()) return 0;
  const since = new Date(Date.now() - DAY_MS);

  // Same mobile, enquiry type and vehicle within a day: no second confirmation, and the team alert says "repeat".
  const [earlier] = await tx
    .select({ id: leads.id })
    .from(leads)
    .where(
      and(
        eq(leads.phone, lead.phone),
        eq(leads.enquiryType, lead.enquiryType),
        lead.vehicleSlug ? eq(leads.vehicleSlug, lead.vehicleSlug) : isNull(leads.vehicleSlug),
        ne(leads.id, lead.id),
        gte(leads.createdAt, since),
      ),
    )
    .limit(1);
  const repeat = Boolean(earlier);
  const rows: (typeof leadNotifications.$inferInsert)[] = [];

  const customer = wa.customerConfirmations ? customerMessage(lead, { enquiryTemplates: wa.enquiryTemplates }) : null;
  const customerTo = toWhatsAppNumber(lead.phone);
  if (customer && customerTo) {
    let skipReason: string | null = repeat ? "repeat" : null;
    if (!skipReason) {
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(leadNotifications)
        .where(
          and(
            eq(leadNotifications.audience, "customer"),
            eq(leadNotifications.recipient, customerTo),
            ne(leadNotifications.status, "skipped"),
            gte(leadNotifications.createdAt, since),
          ),
        );
      if (n >= CUSTOMER_DAILY_CAP) skipReason = "daily_limit";
    }
    rows.push({ leadId: lead.id, audience: "customer", recipient: customerTo, ...customer, status: skipReason ? "skipped" : "pending", skipReason });
  }

  const team = wa.teamAlerts ? teamMessage(lead, { repeat, enquiryTemplates: wa.enquiryTemplates }) : null;
  if (team) {
    const audience: NotificationAudience = alertTeam(lead.enquiryType, wa.serviceRecipients.length);
    const numbers = audience === "service" ? wa.serviceRecipients : wa.salesRecipients;
    const recipients = new Set(numbers.map(toWhatsAppNumber).filter((n): n is string => Boolean(n)));
    for (const recipient of recipients) rows.push({ leadId: lead.id, audience, recipient, ...team });
    const local = wa.alertLocationNumbers && locationWhatsapp ? toWhatsAppNumber(locationWhatsapp) : null;
    if (local && !recipients.has(local)) rows.push({ leadId: lead.id, audience: "location", recipient: local, ...team });
  }

  if (rows.length) await tx.insert(leadNotifications).values(rows).onConflictDoNothing();
  return rows.length;
}

/**
 * Queues the messages a lead never got, because it came in while WhatsApp alerts (or alerts for its enquiry type)
 * were switched off. Queues nothing for a lead that already has messages, so a double click can't send twice.
 * Returns how many were queued; send them with dispatchLeadNotifications.
 */
export async function queueMissedNotifications(leadId: string, wa: WhatsAppSettings, locationWhatsapp?: string | null) {
  return db.transaction(async (tx) => {
    // Locks the lead, so two clicks at once queue in turn and the second finds the first one's messages.
    const [lead] = await tx.select().from(leads).where(eq(leads.id, leadId)).for("update");
    if (!lead) return 0;
    const [existing] = await tx.select({ id: leadNotifications.id }).from(leadNotifications).where(eq(leadNotifications.leadId, leadId)).limit(1);
    if (existing) return 0;
    return queueLeadNotifications(tx, lead, wa, locationWhatsapp);
  });
}

/** Previews and local development may message only the numbers in WHATSAPP_TEST_RECIPIENTS. */
function allowedRecipient(to: string) {
  if (process.env.VERCEL_ENV === "production") return true;
  return (process.env.WHATSAPP_TEST_RECIPIENTS ?? "")
    .split(/[\s,]+/)
    .map(toWhatsAppNumber)
    .includes(to);
}

type Outcome = "sent" | "retry" | "uncertain" | "failed" | "skipped" | "busy";

/** Claims one queued message and sends it. `manual` (an admin's Resend) ignores the 24-hour expiry. */
export async function sendNotification(id: string, { manual = false } = {}): Promise<Outcome> {
  const [n] = await db
    .update(leadNotifications)
    .set({ status: "sending", attempts: sql`${leadNotifications.attempts} + 1`, updatedAt: new Date() })
    .where(and(eq(leadNotifications.id, id), inArray(leadNotifications.status, ["pending", "retry"])))
    .returning();
  if (!n) return "busy";

  // Every later write only applies while the row is still ours, so a status webhook that already arrived wins.
  const mine = and(eq(leadNotifications.id, n.id), eq(leadNotifications.status, "sending"));
  const close = async (status: "failed" | "skipped", reason: string, code?: string) => {
    await db
      .update(leadNotifications)
      .set(
        status === "skipped"
          ? { status, skipReason: reason, updatedAt: new Date() }
          : { status, failedAt: new Date(), lastErrorCode: code ?? null, lastError: reason, updatedAt: new Date() },
      )
      .where(mine);
  };

  if (!manual && Date.now() - n.createdAt.getTime() > EXPIRE_HOURS * 3600_000) {
    await close("failed", "Not sent within 24 hours, so it was dropped as out of date", "expired");
    return "failed";
  }
  if (!allowedRecipient(n.recipient)) {
    await close("skipped", "not_test_recipient");
    return "skipped";
  }
  if (n.audience === "customer") {
    const [optOut] = await db.select().from(contactOptOuts).where(eq(contactOptOuts.phone, fromWhatsAppNumber(n.recipient))).limit(1);
    // A STOP sent after this enquiry wins; a new enquiry with the consent box ticked is fresh consent for its confirmation.
    if (optOut && optOut.createdAt > n.createdAt) {
      await close("skipped", "opted_out");
      return "skipped";
    }
  }

  const result = await sendTemplate({ to: n.recipient, template: n.template, params: n.params, buttonParam: n.buttonParam, ref: n.id });

  if (result.ok) {
    await db
      .update(leadNotifications)
      .set({
        providerMessageId: result.messageId,
        sentAt: sql`coalesce(${leadNotifications.sentAt}, now())`,
        status: sql`case when ${leadNotifications.status} = 'sending' then 'sent' else ${leadNotifications.status} end`,
        lastErrorCode: null,
        lastError: null,
        updatedAt: new Date(),
      })
      .where(eq(leadNotifications.id, n.id));
    if (n.audience !== "customer") await db.update(leads).set({ notified: true }).where(eq(leads.id, n.leadId));
    return "sent";
  }

  console.error(`[whatsapp] ${n.template} to ${maskNumber(n.recipient)} failed (attempt ${n.attempts}): ${result.code} ${result.error}`);
  if (!result.retryable || n.attempts >= MAX_ATTEMPTS) {
    await close("failed", result.error, result.code);
    return "failed";
  }
  const wait = result.uncertain ? UNCERTAIN_WAIT_MINUTES : BACKOFF_MINUTES[n.attempts - 1];
  await db
    .update(leadNotifications)
    .set({ status: "retry", nextAttemptAt: minutesFromNow(wait), lastErrorCode: result.code, lastError: result.error, updatedAt: new Date() })
    .where(mine);
  return result.uncertain ? "uncertain" : "retry";
}

/** Sends a new lead's queued messages, with one quick retry for a passing error. Runs after the visitor's response. */
export async function dispatchLeadNotifications(leadId: string) {
  const due = await db
    .select({ id: leadNotifications.id })
    .from(leadNotifications)
    .where(and(eq(leadNotifications.leadId, leadId), eq(leadNotifications.status, "pending")));
  await Promise.all(
    due.map(async ({ id }) => {
      if ((await trySend(id)) === "retry") {
        await new Promise((r) => setTimeout(r, 3000));
        await trySend(id);
      }
    }),
  );
}

/** One message's database or network error must not stop the others; a row left "sending" is recovered later. */
async function trySend(id: string) {
  try {
    return await sendNotification(id);
  } catch (e) {
    console.error(`[whatsapp] sending ${id} failed`, e);
    return "busy" as const;
  }
}

/** Sends messages whose retry time has come, oldest first. */
export async function dispatchDue(limit = 20) {
  const due = await db
    .select({ id: leadNotifications.id })
    .from(leadNotifications)
    .where(and(inArray(leadNotifications.status, ["pending", "retry"]), lte(leadNotifications.nextAttemptAt, new Date())))
    .orderBy(asc(leadNotifications.nextAttemptAt))
    .limit(limit);
  for (const { id } of due) await trySend(id);
  return due.length;
}

/** Puts messages stuck in "sending" (a function stopped mid-send) back in the queue. */
export async function recoverStale() {
  const rows = await db
    .update(leadNotifications)
    .set({ status: "retry", nextAttemptAt: new Date(), updatedAt: new Date() })
    .where(and(eq(leadNotifications.status, "sending"), lt(leadNotifications.updatedAt, minutesFromNow(-UNCERTAIN_WAIT_MINUTES))))
    .returning({ id: leadNotifications.id });
  return rows.length;
}

export async function pruneEvents(days = 90) {
  const rows = await db
    .delete(whatsappEvents)
    .where(lt(whatsappEvents.receivedAt, new Date(Date.now() - days * DAY_MS)))
    .returning({ id: whatsappEvents.id });
  return rows.length;
}

/** Admin "Resend": queues a failed or skipped message again and sends it now. */
export async function resendNotification(id: string) {
  const [row] = await db
    .update(leadNotifications)
    .set({ status: "pending", attempts: 0, nextAttemptAt: new Date(), skipReason: null, lastErrorCode: null, lastError: null, failedAt: null, updatedAt: new Date() })
    .where(and(eq(leadNotifications.id, id), inArray(leadNotifications.status, ["failed", "skipped", "retry"])))
    .returning({ id: leadNotifications.id });
  return row ? sendNotification(row.id, { manual: true }) : "busy";
}

/* ------------------------------------------------------------------ */
/* Delivery status from Meta's webhook                                 */
/* ------------------------------------------------------------------ */

/** Which statuses each webhook status may replace. Statuses only move forward, even when webhooks arrive out of order. */
const MOVES_FROM: Record<"sent" | "delivered" | "read" | "failed", NotificationStatus[]> = {
  sent: ["pending", "sending", "retry"],
  delivered: ["pending", "sending", "retry", "sent", "failed"],
  read: ["pending", "sending", "retry", "sent", "delivered", "failed"],
  failed: ["pending", "sending", "retry", "sent"],
};

export type StatusUpdate = {
  messageId: string;
  status: string;
  timestamp?: string;
  ref?: string;
  error?: { code?: number | string; title?: string; message?: string; details?: string };
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function applyStatus(u: StatusUpdate) {
  if (!(u.status in MOVES_FROM)) return false;
  const status = u.status as keyof typeof MOVES_FROM;
  const target = u.ref && UUID.test(u.ref) ? eq(leadNotifications.id, u.ref) : eq(leadNotifications.providerMessageId, u.messageId);
  const at = u.timestamp && /^\d+$/.test(u.timestamp) ? new Date(Number(u.timestamp) * 1000) : new Date();
  const keep = (col: AnyColumn) => sql`coalesce(${col}, ${at.toISOString()}::timestamptz)`;

  const stamped = await db
    .update(leadNotifications)
    .set({
      providerMessageId: sql`coalesce(${leadNotifications.providerMessageId}, ${u.messageId})`,
      ...(status === "sent" ? { sentAt: keep(leadNotifications.sentAt) } : {}),
      ...(status === "delivered" ? { deliveredAt: keep(leadNotifications.deliveredAt) } : {}),
      ...(status === "read" ? { deliveredAt: keep(leadNotifications.deliveredAt), readAt: keep(leadNotifications.readAt) } : {}),
      updatedAt: new Date(),
    })
    .where(target)
    .returning({ id: leadNotifications.id });
  if (!stamped.length) return false;

  // Failure details are kept only when the message really ends up failed, not for a late "failed" after delivery.
  await db
    .update(leadNotifications)
    .set({
      status,
      ...(status === "failed"
        ? {
            failedAt: at,
            lastErrorCode: u.error?.code != null ? String(u.error.code) : "failed",
            lastError: [u.error?.title ?? u.error?.message, u.error?.details].filter(Boolean).join(": ").slice(0, 500) || "Delivery failed",
          }
        : {}),
    })
    .where(and(target, inArray(leadNotifications.status, MOVES_FROM[status])));
  return true;
}

export function maskNumber(n: string) {
  return n.length > 6 ? `${n.slice(0, 4)}•••••${n.slice(-3)}` : n;
}
