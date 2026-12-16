"use server";

import { createHash } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { after } from "next/server";
import { db } from "@/db";
import { leads, type LeadEvent } from "@/db/schema";
import { getActiveTracking, getFormOptions, getLiveOffer, getLocations, getSiteSettings, getWhatsAppSettings } from "@/lib/data/public";
import { whatsappHref } from "@/lib/format";
import { BRAND } from "@/lib/brand";
import { parseSubmittedAttribution } from "@/lib/attribution";
import { adPlatform } from "@/lib/leads/campaign";
import { leadChannel } from "@/lib/leads/channel";
import { nextLeadCode } from "@/lib/leads/codes";
import { sendLeadToMeta } from "@/lib/leads/meta-capi";
import { leadRecipients, notifyDealership } from "@/lib/leads/notify";
import { CONSENT_WORDING, leadInputSchema, type LeadFormState } from "@/lib/leads/schema";
import { dispatchDue, dispatchLeadNotifications, queueLeadNotifications } from "@/lib/whatsapp/outbox";
import { unstable_rethrow } from "next/navigation";
import { leadSegment } from "@/lib/leads/segment";
import { SPAM_TRAP_CODE, usedCarSummary, withDetails } from "@/lib/leads/options";

const MIN_FILL_MS = 2500; // humans take longer than this to fill a form
const RATE_WINDOW_MIN = 10;
const RATE_MAX = 6;

function hashIp(ip: string) {
  return createHash("sha256")
    .update(`${process.env.IP_HASH_SALT ?? "vwb"}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}

async function verifyTurnstile(token: string | null, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  });
  const data = (await res.json().catch(() => ({}))) as { success?: boolean };
  return Boolean(data.success);
}

const ECHO_FIELDS = [
  "name", "phone", "email", "vehicleSlug", "locationSlug", "preferredDate", "preferredTime", "registrationNumber", "serviceType", "message", "consent",
  "usedCarIntent", "carModel", "carYear", "budget",
];

/** Values sent back after a validation error so the visitor does not have to retype them. */
function echoValues(raw: Record<string, string>) {
  return Object.fromEntries(ECHO_FIELDS.filter((k) => raw[k]).map((k) => [k, String(raw[k]).slice(0, 1000)]));
}

/**
 * Saves a website enquiry. If saving fails (database or a service it calls is down), the visitor gets a message on the
 * form with their details kept, instead of the page's error screen and an empty form.
 */
export async function submitLead(prev: LeadFormState, formData: FormData): Promise<LeadFormState> {
  try {
    return await saveLead(prev, formData);
  } catch (e) {
    unstable_rethrow(e);
    console.error("Lead submission failed", e);
    const raw = Object.fromEntries([...formData.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
    return {
      status: "error",
      message: "Sorry, we couldn't send your request just now. Please try again in a minute, or call or WhatsApp us.",
      values: echoValues(raw),
    };
  }
}

async function saveLead(_prev: LeadFormState, formData: FormData): Promise<LeadFormState> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "0.0.0.0";

  // Spam traps: hidden honeypot field and minimum fill time. Bots get a silent fake success.
  const honeypot = String(formData.get("company_website") ?? "");
  const startedAt = Number(formData.get("started_at") ?? 0);
  if (honeypot || (startedAt && Date.now() - startedAt < MIN_FILL_MS)) {
    return { status: "success", leadCode: SPAM_TRAP_CODE, enquiryType: String(formData.get("enquiryType") ?? "") };
  }

  const raw = Object.fromEntries(
    [...formData.entries()].filter(([k]) => !k.startsWith("$ACTION")).map(([k, v]) => [k, typeof v === "string" ? v : ""]),
  );
  const parsed = leadInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors, values: echoValues(raw) };
  }
  const input = parsed.data;

  if (!(await verifyTurnstile(String(formData.get("cf-turnstile-response") ?? "") || null, ip))) {
    return { status: "error", message: "Verification failed. Please try again.", values: echoValues(raw) };
  }

  const ipHash = hashIp(ip);
  const windowStart = new Date(Date.now() - RATE_WINDOW_MIN * 60_000);
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(leads)
    .where(and(eq(leads.ipHash, ipHash), gte(leads.createdAt, windowStart)));
  if (count >= RATE_MAX) {
    return { status: "error", message: "We've received several requests from you already. Our team will be in touch shortly.", values: echoValues(raw) };
  }

  // Resolve slugs against the live catalogue so stored names are trustworthy.
  const options = await getFormOptions();
  const vehicle = options.vehicles.find((v) => v.slug === input.vehicleSlug);
  const location = options.locations.find((l) => l.slug === input.locationSlug);
  const offer = input.offerSlug ? await getLiveOffer(input.offerSlug) : null;

  const { last, first, touches, visits } = parseSubmittedAttribution(input.attribution);
  // Das WeltAuto enquiries keep buy / sell in serviceType and the car details at the top of the message.
  const usedCar = input.enquiryType === "used_car" ? usedCarSummary({ intent: input.usedCarIntent, carModel: input.carModel, carYear: input.carYear, budget: input.budget }) : null;
  const leadCode = await nextLeadCode(input.enquiryType);
  const history: LeadEvent[] = [{ at: new Date().toISOString(), by: "website", action: "Lead created" }];
  const [whatsapp, site, tracking] = await Promise.all([getWhatsAppSettings(), getSiteSettings(), getActiveTracking()]);
  const locationWhatsapp =
    whatsapp.enabled && whatsapp.alertLocationNumbers && location ? (await getLocations()).find((l) => l.slug === location.slug)?.whatsapp : null;

  // WhatsApp messages are queued in the same transaction, so they exist only if the lead was saved.
  const lead = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(leads)
      .values({
        leadCode,
        enquiryType: input.enquiryType,
        name: input.name,
        phone: input.phone,
        email: input.email ?? null,
        vehicleSlug: vehicle?.slug ?? null,
        vehicleName: vehicle?.name ?? null,
        locationSlug: location?.slug ?? null,
        locationName: location?.name ?? null,
        preferredDate: input.preferredDate ?? null,
        preferredTime: input.preferredTime ?? null,
        registrationNumber: input.registrationNumber ?? null,
        serviceType: usedCar?.serviceType ?? input.serviceType ?? null,
        offerSlug: offer?.slug ?? null,
        message: usedCar ? withDetails(usedCar.details, input.message) : (input.message ?? null),
        consent: true,
        consentAt: new Date(),
        consentWording: CONSENT_WORDING,
        sourcePage: input.sourcePage ?? null,
        formId: input.formId ?? null,
        campaignName: offer?.title ?? (input.formId?.startsWith("lp-") ? input.formId.slice(3) : null) ?? last.utm_campaign ?? null,
        utmSource: last.utm_source ?? null,
        utmMedium: last.utm_medium ?? null,
        utmCampaign: last.utm_campaign ?? null,
        utmTerm: last.utm_term ?? null,
        utmContent: last.utm_content ?? null,
        utmId: last.utm_id ?? last.gad_campaignid ?? null,
        gclid: last.gclid ?? null,
        fbclid: last.fbclid ?? null,
        referrer: last.referrer ?? null,
        landingPage: last.landing_page ?? null,
        firstTouch: first,
        lastTouch: Object.keys(last).length ? last : null,
        journey: touches.length ? { visits, touches } : null,
        channel: leadChannel(last),
        adPlatform: adPlatform(last),
        history,
        ipHash,
        userAgent: (h.get("user-agent") ?? "").slice(0, 300),
      })
      .returning();
    await queueLeadNotifications(tx, row, whatsapp, locationWhatsapp);
    return row;
  });

  const recipients = leadRecipients(site.notifyEmails);
  const jar = await cookies();
  const visitor = {
    ip: ip === "0.0.0.0" ? "" : ip,
    userAgent: h.get("user-agent") ?? "",
    fbp: jar.get("_fbp")?.value,
    fbc: jar.get("_fbc")?.value,
  };

  after(async () => {
    const [emailed] = await Promise.all([
      notifyDealership(lead, recipients),
      // Never throws into the visitor's request: the lead is already saved, and unsent messages stay queued.
      dispatchLeadNotifications(lead.id)
        .then(() => dispatchDue(10))
        .catch((e) => console.error("[whatsapp] dispatch failed", e)),
      sendLeadToMeta(lead, visitor, tracking.metaPixelId),
    ]);
    if (emailed) await db.update(leads).set({ notified: true }).where(eq(leads.id, lead.id));
  });

  // After-sales enquiries (service, insurance, accessories, pre-owned) chat with the service desk's WhatsApp.
  const chatNumber = (leadSegment(input.enquiryType) === "after_sales" && site.serviceWhatsappNumber) || site.whatsappNumber;
  const whatsappUrl = chatNumber
    ? whatsappHref(
        chatNumber,
        `Hello ${site.dealerName || BRAND.name}, I just submitted an enquiry (${leadCode})${vehicle ? ` for the ${vehicle.name}` : ""}. My name is ${input.name}.`,
      )
    : undefined;

  return { status: "success", leadCode, enquiryType: input.enquiryType, vehicleName: vehicle?.name, whatsappUrl };
}
