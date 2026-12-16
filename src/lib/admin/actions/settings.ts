"use server";

import bcrypt from "bcryptjs";
import { and, eq, ne, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { leadNotifications, leads, LEAD_TYPES, seoPages, settings, users, type LeadEvent } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import { bool, fail, int, json, ok, optStr, str, type ActionState } from "@/lib/admin/form";
import { checkImages } from "@/lib/admin/images";
import { normaliseIndianMobile, NOTIFICATION_AUDIENCE_LABELS } from "@/lib/format";
import { parseOutcomeConversions } from "@/lib/leads/conversions";
import {
  DEFAULT_HOMEPAGE,
  DEFAULT_SITE,
  HOMEPAGE_SECTION_KEYS,
  type AboutSettings,
  type HomepageSettings,
  type SiteSettings,
  type TrackingSettings,
  type WhatsAppSettings,
} from "@/lib/settings-types";
import { resendNotification } from "@/lib/whatsapp/outbox";
import { toWhatsAppNumber } from "@/lib/whatsapp/templates";

async function putSetting(key: string, value: unknown) {
  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  updateTag("settings");
}

const digits = (v: string) => v.replace(/[^\d+]/g, "");

export async function saveSiteSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin("admin");
  const logoUrl = str(fd, "logoUrl");
  const imgErr = checkImages([logoUrl]);
  if (imgErr) return fail(imgErr);
  const whatsapp = str(fd, "whatsappNumber").replace(/\D/g, "");
  if (whatsapp && !/^(91)?[6-9]\d{9}$/.test(whatsapp)) return fail("Sales WhatsApp number should be a 10-digit Indian mobile (optionally with 91).");
  const serviceWhatsapp = str(fd, "serviceWhatsappNumber").replace(/\D/g, "");
  if (serviceWhatsapp && !/^(91)?[6-9]\d{9}$/.test(serviceWhatsapp)) return fail("Service WhatsApp number should be a 10-digit Indian mobile (optionally with 91).");
  const notifyEmails = str(fd, "notifyEmails")
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (notifyEmails.some((e) => !z.email().safeParse(e).success)) return fail("One of the notification emails is not valid.");

  const value: SiteSettings = {
    brandName: str(fd, "brandName") || DEFAULT_SITE.brandName,
    dealerName: str(fd, "dealerName") || DEFAULT_SITE.dealerName,
    tagline: str(fd, "tagline"),
    salesPhone: digits(str(fd, "salesPhone")),
    servicePhone: digits(str(fd, "servicePhone")),
    whatsappNumber: whatsapp,
    whatsappGreeting: str(fd, "whatsappGreeting"),
    serviceWhatsappNumber: serviceWhatsapp,
    salesEmail: str(fd, "salesEmail"),
    serviceEmail: str(fd, "serviceEmail"),
    logoUrl,
    notifyEmails,
    socials: {
      facebook: str(fd, "social.facebook") || undefined,
      instagram: str(fd, "social.instagram") || undefined,
      youtube: str(fd, "social.youtube") || undefined,
      x: str(fd, "social.x") || undefined,
      linkedin: str(fd, "social.linkedin") || undefined,
    },
  };
  await putSetting("site", value);
  return ok("Site settings saved.");
}

export async function saveTracking(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin("admin");
  const clean = (k: string) => str(fd, k).replace(/[^A-Za-z0-9_-]/g, "");
  const gtmId = clean("gtmId");
  const ga4Id = clean("ga4Id");
  const googleAdsId = clean("googleAdsId");
  const metaPixelId = clean("metaPixelId");
  if (gtmId && !/^GTM-[A-Z0-9]+$/.test(gtmId)) return fail("GTM ID should look like GTM-XXXXXXX");
  if (ga4Id && !/^G-[A-Z0-9]+$/.test(ga4Id)) return fail("GA4 Measurement ID should look like G-XXXXXXXXXX");
  if (googleAdsId && !/^AW-\d+$/.test(googleAdsId)) return fail("Google Ads ID should look like AW-123456789");
  if (metaPixelId && !/^\d+$/.test(metaPixelId)) return fail("Meta Pixel ID should be numeric");
  const labels: Record<string, string> = {};
  for (const k of ["default", ...LEAD_TYPES]) {
    const v = clean(`label.${k}`);
    if (v) labels[k] = v;
  }
  const outcomes = parseOutcomeConversions((k) => str(fd, k));
  if ("error" in outcomes) return fail(outcomes.error);
  const value: TrackingSettings = { gtmId, ga4Id, googleAdsId, metaPixelId, googleAdsLabels: labels, outcomeConversions: outcomes.value };
  await putSetting("tracking", value);
  return ok("Tracking settings saved.");
}

export async function saveWhatsApp(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin("admin");
  const numbers = (k: string) => {
    const raw = str(fd, k).split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
    const parsed = raw.map((n) => toWhatsAppNumber(n));
    return { list: [...new Set(parsed.filter((n): n is string => Boolean(n)).map((n) => n.slice(2)))], bad: raw.filter((_, i) => !parsed[i]) };
  };
  const sales = numbers("salesRecipients");
  const service = numbers("serviceRecipients");
  const bad = [...sales.bad, ...service.bad];
  if (bad.length) return fail(`Not a valid Indian mobile number: ${bad.join(", ")}`);

  const value: WhatsAppSettings = {
    enabled: bool(fd, "enabled"),
    customerConfirmations: bool(fd, "customerConfirmations"),
    teamAlerts: bool(fd, "teamAlerts"),
    salesRecipients: sales.list,
    serviceRecipients: service.list,
    alertLocationNumbers: bool(fd, "alertLocationNumbers"),
    notificationOnlyNumber: bool(fd, "notificationOnlyNumber"),
    enquiryTemplates: bool(fd, "enquiryTemplates"),
    missedCallAlerts: bool(fd, "missedCallAlerts"),
  };
  if (value.enabled && value.teamAlerts && !value.salesRecipients.length && !value.serviceRecipients.length) {
    return fail("Add at least one sales or service number for team alerts, or turn team alerts off.");
  }
  await putSetting("whatsapp", value);
  return ok(value.enabled ? "WhatsApp settings saved. New leads will send messages." : "WhatsApp settings saved. Sending is switched off.");
}

/** Lead page "Resend": queues a failed or skipped WhatsApp message again and sends it straight away. */
export async function resendWhatsApp(fd: FormData) {
  const user = await requireAdmin();
  const id = str(fd, "id");
  const [n] = await db.select().from(leadNotifications).where(eq(leadNotifications.id, id)).limit(1);
  if (!n) return;
  const outcome = await resendNotification(n.id);
  const event: LeadEvent = {
    at: new Date().toISOString(),
    by: user.name,
    action: `WhatsApp to ${NOTIFICATION_AUDIENCE_LABELS[n.audience]?.toLowerCase() ?? n.audience} resent (${outcome})`,
  };
  await db
    .update(leads)
    .set({ history: sql`${leads.history} || ${JSON.stringify([event])}::jsonb` })
    .where(eq(leads.id, n.leadId));
  refresh();
}

export async function saveAbout(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const value: AboutSettings = { intro: str(fd, "intro"), body: str(fd, "body") };
  await putSetting("about", value);
  return ok("About page saved.");
}

export async function saveHomepage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const sections = json(
    fd,
    "sections",
    z.array(
      z.object({
        key: z.enum(HOMEPAGE_SECTION_KEYS),
        enabled: z.boolean(),
        eyebrow: z.string().optional(),
        title: z.string().optional(),
        subtitle: z.string().optional(),
      }),
    ),
    [],
  );
  if (!sections.length) return fail("Section list could not be read");
  const value: HomepageSettings = {
    heroHeadline: str(fd, "heroHeadline") || DEFAULT_HOMEPAGE.heroHeadline,
    heroSubline: str(fd, "heroSubline"),
    sections,
  };
  await putSetting("homepage", value);
  return ok("Homepage updated.");
}

export async function saveSeoPage(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const path = str(fd, "path");
  if (!path.startsWith("/")) return fail("Path must start with /");
  const ogImage = optStr(fd, "ogImage");
  const imgErr = checkImages([ogImage]);
  if (imgErr) return fail(imgErr);
  await db
    .insert(seoPages)
    .values({ path, title: str(fd, "title"), description: str(fd, "description"), ogImage })
    .onConflictDoUpdate({
      target: seoPages.path,
      set: { title: str(fd, "title"), description: str(fd, "description"), ogImage, updatedAt: new Date() },
    });
  updateTag("seo");
  return ok(`SEO saved for ${path}`);
}

export async function deleteSeoPage(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (id) await db.delete(seoPages).where(eq(seoPages.id, id));
  updateTag("seo");
}

/* -------------------------------- Leads -------------------------------- */

/* -------------------------------- Users -------------------------------- */

export async function saveUser(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireAdmin("admin");
  const id = int(fd, "id");
  const email = str(fd, "email").toLowerCase();
  const name = str(fd, "name");
  const role = str(fd, "role") === "admin" ? "admin" : "marketing";
  const active = bool(fd, "active");
  const password = str(fd, "password");
  const phoneInput = str(fd, "phone");
  const phone = phoneInput ? normaliseIndianMobile(phoneInput) : null;
  if (phoneInput && !phone) return fail("Mobile should be a 10-digit Indian mobile number.");
  if (!name || !z.email().safeParse(email).success) return fail("Name and a valid email are required");
  if (password && password.length < 10) return fail("Password must be at least 10 characters");

  if (id) {
    if (id === me.id && (role !== "admin" || !active)) return fail("You can't remove your own admin access.");
    if (role !== "admin" || !active) {
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(and(eq(users.role, "admin"), eq(users.active, true), ne(users.id, id)));
      if (count === 0) return fail("At least one active administrator is required.");
    }
    await db
      .update(users)
      .set({ email, name, role, active, phone, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) })
      .where(eq(users.id, id));
    return ok("User updated.");
  }
  if (!password) return fail("Set an initial password for the new user");
  try {
    await db.insert(users).values({ email, name, role, active, phone, passwordHash: await bcrypt.hash(password, 12) });
  } catch (e) {
    if (e instanceof Error && /unique/i.test(e.message)) return fail("A user with this email already exists");
    throw e;
  }
  return ok("User created. Share the password with them securely.");
}
