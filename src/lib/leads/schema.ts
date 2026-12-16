import { z } from "zod";
import { LEAD_TYPES } from "@/db/schema";
import { MAX_SUBMITTED_CHARS } from "@/lib/attribution";
import { normaliseIndianMobile } from "@/lib/format";
import { isUsedCarIntent } from "@/lib/leads/options";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const leadInputSchema = z
  .object({
    enquiryType: z.enum(LEAD_TYPES),
    name: z.string().trim().min(2, "Please enter your name").max(80),
    phone: z
      .string()
      .trim()
      .transform((v, ctx) => {
        const n = normaliseIndianMobile(v);
        if (!n) {
          ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number" });
          return z.NEVER;
        }
        return n;
      }),
    email: z
      .string()
      .trim()
      .max(120)
      .optional()
      .transform((v) => (v ? v.toLowerCase() : undefined))
      .refine((v) => !v || z.email().safeParse(v).success, "Enter a valid email address"),
    vehicleSlug: optionalText(80),
    locationSlug: optionalText(80),
    preferredDate: optionalText(10).refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Invalid date"),
    preferredTime: optionalText(40),
    registrationNumber: optionalText(16).transform((v) => v?.toUpperCase().replace(/\s+/g, "")),
    serviceType: optionalText(80),
    offerSlug: optionalText(120),
    message: optionalText(1000),
    // Das WeltAuto (used_car) enquiries: buy or sell, the car's model and year (sell) or the budget (buy).
    usedCarIntent: optionalText(10),
    carModel: optionalText(80),
    carYear: optionalText(4).refine((v) => !v || /^(19|20)\d{2}$/.test(v), "Choose a valid year"),
    budget: optionalText(40),
    consent: z.literal("on", { message: "Please agree to be contacted" }),
    sourcePage: optionalText(300),
    formId: optionalText(60),
    // Never fails the form: over-long attribution is dropped rather than shown to the visitor as an error.
    attribution: z
      .string()
      .optional()
      .transform((v) => (v && v.length <= MAX_SUBMITTED_CHARS ? v : undefined)),
  })
  .superRefine((d, ctx) => {
    if (d.enquiryType === "test_drive") {
      if (!d.vehicleSlug) ctx.addIssue({ code: "custom", path: ["vehicleSlug"], message: "Choose a vehicle" });
      if (!d.locationSlug) ctx.addIssue({ code: "custom", path: ["locationSlug"], message: "Choose a showroom" });
    }
    if (d.enquiryType === "service") {
      if (!d.vehicleSlug && !d.message)
        ctx.addIssue({ code: "custom", path: ["vehicleSlug"], message: "Tell us your vehicle model" });
      if (!d.locationSlug) ctx.addIssue({ code: "custom", path: ["locationSlug"], message: "Choose a workshop" });
    }
    if (d.enquiryType === "used_car") {
      if (!isUsedCarIntent(d.usedCarIntent))
        ctx.addIssue({ code: "custom", path: ["usedCarIntent"], message: "Tell us whether you want to buy or sell" });
      else if (d.usedCarIntent === "sell" && !d.carModel)
        ctx.addIssue({ code: "custom", path: ["carModel"], message: "Tell us the make and model of your car" });
    }
    // Runs even when other fields failed, so every missing field is flagged on the first submit rather than after the
    // visitor has fixed the others. Only plain optional fields are read, so a partly invalid form is safe here.
  }, { when: () => true });

export type LeadInput = z.infer<typeof leadInputSchema>;

/** Version of the consent checkbox text in lead-form.tsx, saved on every lead. Change it whenever that text changes. */
export const CONSENT_WORDING = "enquiry-contact-2026-12";

export type LeadFormState =
  | { status: "idle" }
  | { status: "error"; message: string; fieldErrors?: Record<string, string>; values?: Record<string, string> }
  | { status: "success"; leadCode: string; enquiryType: string; vehicleName?: string; whatsappUrl?: string };
