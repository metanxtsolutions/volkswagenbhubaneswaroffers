"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import { fail, json, ok, str, type ActionState } from "@/lib/admin/form";
import { toLeadRow, type LeadRow } from "@/lib/admin/lead-rows";
import { normaliseIndianMobile } from "@/lib/format";
import { saveLeadWork, type LeadChanges } from "@/lib/leads/work";
import type { LeadTeamSettings, TeamMember } from "@/lib/settings-types";

export type RowSave = { ok: boolean; message?: string; error?: string; row?: LeadRow };

/**
 * Leads list: saves one row's owner, status, follow-up date or a logged call. The list isn't refreshed, so the row
 * stays in place even when it no longer matches the filters; the next page load moves it.
 */
export async function saveLeadRow(id: string, changes: Pick<LeadChanges, "status" | "assignedTo" | "followUpOn" | "visitOn" | "remark">): Promise<RowSave> {
  const user = await requireAdmin();
  const { status, assignedTo, followUpOn, visitOn, remark } = changes;
  const r = await saveLeadWork(user.name, id, { status, assignedTo, followUpOn, visitOn, remark });
  return r.ok ? { ok: true, message: r.message, row: toLeadRow(r.lead) } : { ok: false, error: r.error };
}

/** Lead page "Log a call": status, owner, dates and the call's remark together. */
export async function logLeadCall(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const r = await saveLeadWork(user.name, str(fd, "id"), {
    status: str(fd, "status"),
    assignedTo: str(fd, "assignedTo"),
    followUpOn: str(fd, "followUpOn"),
    visitOn: str(fd, "visitOn"),
    remark: str(fd, "remark"),
  });
  if (!r.ok) return fail(r.error);
  refresh();
  return ok(r.message);
}

/** Lead page "Customer & enquiry": details learnt on the phone. Only the fields the form sends are changed. */
export async function saveLeadDetails(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireAdmin();
  const field = (k: string) => (fd.has(k) ? str(fd, k) : undefined);
  const exchange = field("exchangeCar");
  const r = await saveLeadWork(user.name, str(fd, "id"), {
    name: field("name"),
    email: field("email"),
    vehicleSlug: field("vehicleSlug"),
    variant: field("variant"),
    locationSlug: field("locationSlug"),
    exchangeCar: exchange === undefined ? undefined : exchange === "yes" ? true : exchange === "no" ? false : null,
    registrationNumber: field("registrationNumber"),
    serviceType: field("serviceType"),
  });
  if (!r.ok) return fail(r.error);
  refresh();
  return ok(r.message === "No changes." ? r.message : "Details saved.");
}

const memberSchema = z.array(z.object({ name: z.string(), branch: z.string().optional(), phone: z.string().optional() }));

/** Admin → Settings → Lead owners: each team's CR callers, offered as owners on the leads list and lead page. */
export async function saveLeadTeam(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin("admin");
  const team = (key: string): TeamMember[] | string => {
    const out: TeamMember[] = [];
    for (const m of json(fd, key, memberSchema, [])) {
      const name = m.name.trim().replace(/\s+/g, " ").slice(0, 80);
      const branch = (m.branch ?? "").trim().slice(0, 60);
      const phoneInput = (m.phone ?? "").trim();
      if (!name && !branch && !phoneInput) continue;
      if (!name) return "Every row needs a name.";
      const phone = phoneInput ? normaliseIndianMobile(phoneInput) : "";
      if (phone === null) return `${name}: enter a 10-digit mobile number, or leave it empty.`;
      if (out.some((x) => x.name.toLowerCase() === name.toLowerCase())) return `${name} is listed twice.`;
      out.push({ name, branch, phone });
    }
    return out;
  };
  const sales = team("sales");
  const afterSales = team("after_sales");
  if (typeof sales === "string") return fail(`Sales: ${sales}`);
  if (typeof afterSales === "string") return fail(`After-sales: ${afterSales}`);
  const value: LeadTeamSettings = { sales, after_sales: afterSales };
  await db
    .insert(settings)
    .values({ key: "leadTeam", value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  updateTag("settings");
  return ok(`Lead owners saved: ${sales.length} sales, ${afterSales.length} after-sales.`);
}
