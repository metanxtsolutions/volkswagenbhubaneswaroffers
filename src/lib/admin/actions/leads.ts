"use server";

import { eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { deletedMetaLeads, leads, type LeadEvent } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import { getLocations, getWhatsAppSettings } from "@/lib/data/public";
import { leadSegment, SEGMENT_PATHS } from "@/lib/leads/segment";
import { dispatchLeadNotifications, queueMissedNotifications } from "@/lib/whatsapp/outbox";

/**
 * Lead page "Send WhatsApp messages": the customer confirmation and team alert for a lead that came in while WhatsApp
 * alerts, or alerts for its enquiry type, were switched off. Uses the current settings, as if the lead were new.
 */
export async function sendMissedWhatsApp(fd: FormData) {
  const user = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(id)) return;
  const [lead] = await db.select({ locationSlug: leads.locationSlug }).from(leads).where(eq(leads.id, id)).limit(1);
  if (!lead) return;
  const wa = await getWhatsAppSettings();
  const locationWhatsapp =
    wa.enabled && wa.alertLocationNumbers && lead.locationSlug ? (await getLocations()).find((l) => l.slug === lead.locationSlug)?.whatsapp : null;
  const queued = await queueMissedNotifications(id, wa, locationWhatsapp);
  if (queued) await dispatchLeadNotifications(id);
  const event: LeadEvent = {
    at: new Date().toISOString(),
    by: user.name,
    action: queued
      ? `WhatsApp messages sent from the lead page (${queued === 1 ? "1 message" : `${queued} messages`})`
      : "No WhatsApp messages sent: the lead already has some, or alerts are switched off",
  };
  await db
    .update(leads)
    .set({ history: sql`${leads.history} || ${JSON.stringify([event])}::jsonb` })
    .where(eq(leads.id, id));
  refresh();
}

/**
 * Permanently deletes a lead, for test or duplicate enquiries. Admins only.
 * Its WhatsApp message records go with it (on delete cascade). Lead IDs are never reused. A Meta lead ad lead's
 * Meta ID is kept in deleted_meta_leads so the Meta sync doesn't import it again.
 */
export async function deleteLead(fd: FormData) {
  const user = await requireAdmin("admin");
  const id = String(fd.get("id") ?? "");
  let back: string = SEGMENT_PATHS.sales;
  if (/^[0-9a-f-]{36}$/.test(id)) {
    const gone = await db.transaction(async (tx) => {
      const [row] = await tx.delete(leads).where(eq(leads.id, id)).returning({ leadCode: leads.leadCode, enquiryType: leads.enquiryType, metaLeadId: leads.metaLeadId });
      if (row?.metaLeadId) {
        await tx.insert(deletedMetaLeads).values({ metaLeadId: row.metaLeadId, leadCode: row.leadCode, deletedBy: user.email }).onConflictDoNothing();
      }
      return row;
    });
    if (gone) {
      console.info(`Lead ${gone.leadCode} deleted by ${user.email}`);
      back = SEGMENT_PATHS[leadSegment(gone.enquiryType)];
    }
  }
  redirect(back);
}
