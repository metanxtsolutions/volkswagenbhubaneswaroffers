/**
 * Saving the team's follow-up work on a lead: status, owner, follow-up and visit dates, call remarks and the customer
 * details learnt on the phone. Used by the leads list (one field at a time) and the lead page (a whole call at once).
 * Every change is written to the lead's history as one entry per field, all with the same time, so the Activity timeline
 * shows them as one update.
 */
import { eq, sql } from "drizzle-orm";
import { after } from "next/server";
import { db } from "@/db";
import { leads, LEAD_STATUSES, type Lead, type LeadEvent, type LeadStatus } from "@/db/schema";
import { getActiveTracking, getFormOptions } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { isMetaLead, shouldReport } from "@/lib/leads/conversions";
import { metaCapiConfigured } from "@/lib/leads/meta-capi";
import { reportOutcomesToMeta } from "@/lib/leads/meta-outcomes";
import { leadSegment } from "@/lib/leads/segment";
import { statusLabel, VISIT_LABELS } from "@/lib/leads/status";

/** Fields to change; a field left out stays as it is, null clears it. */
export type LeadChanges = {
  status?: string;
  assignedTo?: string | null;
  followUpOn?: string | null;
  visitOn?: string | null;
  remark?: string;
  name?: string;
  email?: string | null;
  vehicleSlug?: string | null;
  variant?: string | null;
  locationSlug?: string | null;
  exchangeCar?: boolean | null;
  registrationNumber?: string | null;
  serviceType?: string | null;
};

export type WorkResult = { ok: true; message: string; lead: Lead } | { ok: false; error: string };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const clean = (v: string | null | undefined, max: number) => (v ?? "").trim().replace(/\s+/g, " ").slice(0, max) || null;
const shown = (v: string | null | undefined) => v || "–";

export async function saveLeadWork(by: string, id: string, changes: LeadChanges): Promise<WorkResult> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, error: "Lead not found." };
  const [lead] = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  if (!lead) return { ok: false, error: "Lead not found." };
  const segment = leadSegment(lead.enquiryType);
  const set: Partial<typeof leads.$inferInsert> = {};
  const events: Omit<LeadEvent, "at" | "by">[] = [];
  const details: string[] = [];

  if (changes.status !== undefined) {
    const status = LEAD_STATUSES.find((s) => s === changes.status);
    if (!status) return { ok: false, error: "Pick a status from the list." };
    if (status !== lead.status) {
      set.status = status;
      events.push({ action: `Status: ${statusLabel(lead.status, segment)} → ${statusLabel(status, segment)}`, status });
    }
  }
  if (changes.assignedTo !== undefined) {
    const owner = clean(changes.assignedTo, 80);
    if (owner !== (lead.assignedTo ?? null)) {
      set.assignedTo = owner;
      events.push({ action: owner ? `Owner: ${owner}` : "Owner removed" });
    }
  }
  for (const [key, label] of [
    ["followUpOn", "Next follow-up"],
    ["visitOn", VISIT_LABELS[segment]],
  ] as const) {
    const v = changes[key];
    if (v === undefined) continue;
    if (v !== null && v !== "" && !DAY.test(v)) return { ok: false, error: `${label}: pick a date.` };
    const day = v || null;
    if (day !== (lead[key] ?? null)) {
      set[key] = day;
      events.push({ action: day ? `${label}: ${formatDate(day, { weekday: "short" })}` : `${label} cleared` });
    }
  }

  // Customer details, as learnt on the call. One history entry lists them all.
  if (changes.name !== undefined) {
    const name = clean(changes.name, 120);
    if (!name) return { ok: false, error: "Enter the customer's name." };
    if (name !== lead.name) {
      set.name = name;
      details.push(`Name ${lead.name} → ${name}`);
    }
  }
  if (changes.email !== undefined) {
    const email = clean(changes.email, 160)?.toLowerCase() ?? null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "That email address doesn't look right." };
    if (email !== (lead.email ?? null)) {
      set.email = email;
      details.push(`Email ${shown(email)}`);
    }
  }
  if (changes.vehicleSlug !== undefined || changes.locationSlug !== undefined) {
    const options = await getFormOptions();
    if (changes.vehicleSlug !== undefined) {
      const v = changes.vehicleSlug ? options.vehicles.find((x) => x.slug === changes.vehicleSlug) : null;
      if (changes.vehicleSlug && !v) return { ok: false, error: "Pick a model from the list." };
      if ((v?.slug ?? null) !== (lead.vehicleSlug ?? null)) {
        set.vehicleSlug = v?.slug ?? null;
        set.vehicleName = v?.name ?? null;
        details.push(`Model ${shown(lead.vehicleName)} → ${shown(v?.name)}`);
      }
    }
    if (changes.locationSlug !== undefined) {
      const l = changes.locationSlug ? options.locations.find((x) => x.slug === changes.locationSlug) : null;
      if (changes.locationSlug && !l) return { ok: false, error: "Pick a location from the list." };
      if ((l?.slug ?? null) !== (lead.locationSlug ?? null)) {
        set.locationSlug = l?.slug ?? null;
        set.locationName = l?.name ?? null;
        details.push(`Location ${shown(lead.locationName)} → ${shown(l?.name)}`);
      }
    }
  }
  for (const [key, label, max] of [
    ["variant", "Variant / fuel", 80],
    ["registrationNumber", "Registration no.", 20],
    ["serviceType", "Service requirement", 80],
  ] as const) {
    if (changes[key] === undefined) continue;
    const v = clean(changes[key], max);
    const value = key === "registrationNumber" ? v?.toUpperCase() ?? null : v;
    if (value !== (lead[key] ?? null)) {
      set[key] = value;
      details.push(`${label} ${shown(value)}`);
    }
  }
  if (changes.exchangeCar !== undefined && changes.exchangeCar !== lead.exchangeCar) {
    set.exchangeCar = changes.exchangeCar;
    details.push(`Exchange car ${changes.exchangeCar === null ? "–" : changes.exchangeCar ? "yes" : "no"}`);
  }
  if (details.length) events.push({ action: `Details: ${details.join("; ")}` });

  const remark = (changes.remark ?? "").trim().slice(0, 1000);
  const now = new Date();
  if (remark) {
    events.push({ action: `Remark: ${remark}`, remark });
    set.lastRemark = remark;
    set.lastRemarkAt = now;
    set.lastRemarkBy = by;
  }
  if (!events.length) return { ok: true, message: "No changes.", lead };

  const at = now.toISOString();
  const history = events.map((e) => ({ at, by, ...e }));
  // Appended in the database, so entries written meanwhile (WhatsApp replies, ad platform reports) are kept.
  const [saved] = await db
    .update(leads)
    .set({ ...set, history: sql`${leads.history} || ${JSON.stringify(history)}::jsonb`, updatedAt: now })
    .where(eq(leads.id, id))
    .returning();

  // Qualified, booked and converted leads from Meta ads are reported to Meta once the admin has its response.
  const status = saved.status as LeadStatus;
  if (isMetaLead(lead) && shouldReport(lead.history, status, status !== lead.status, "meta_ads")) {
    const tracking = await getActiveTracking();
    if (metaCapiConfigured(tracking.metaPixelId)) {
      after(() => reportOutcomesToMeta(id, status, tracking.metaPixelId, tracking.outcomeConversions));
      return { ok: true, message: "Saved. The outcome is being sent to Meta; it shows in Activity.", lead: saved };
    }
  }
  return { ok: true, message: "Saved.", lead: saved };
}
