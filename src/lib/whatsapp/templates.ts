import type { Lead } from "@/db/schema";
import { formatDate, LEAD_TYPE_LABELS } from "@/lib/format";
import { AD_PLATFORM_LABELS, adPlatform } from "@/lib/leads/campaign";

/*
 * WhatsApp message templates. Each one must be approved by Meta (as category UTILITY) before it can be sent;
 * `npm run whatsapp:templates` submits them from these definitions. Changing a body means a new name (_v2),
 * because Meta reviews every wording change and live sending must keep using the approved version.
 */

export const TEMPLATE_LANGUAGE = "en";

export type TemplateButton =
  | { type: "URL"; text: string; url: string; example?: string }
  | { type: "PHONE_NUMBER"; text: string; phone_number: string };

export type TemplateDefinition = {
  name: string;
  body: string;
  footer?: string;
  buttons: TemplateButton[];
  examples: Record<string, string>;
};

/**
 * Numbers and site address baked into the approved templates; resubmit as _v2 if they change. There is no "chat with
 * us" button: messages are sent from the team's own WhatsApp number, so the customer is already in that chat.
 */
export type TemplateContext = { salesPhone: string; servicePhone: string; siteUrl: string };

export const TEMPLATE_NAMES = {
  testDriveReceived: "vwb_test_drive_confirmation_v1",
  serviceReceived: "vwb_service_request_received_v1",
  teamTestDrive: "vwb_team_test_drive_v1",
  teamService: "vwb_team_service_v1",
  // Every other enquiry type (price requests, offers, Das WeltAuto, Meta lead ads…). Sent only once Admin → Settings →
  // WhatsApp "Enquiry confirmations and alerts" is ticked, after Meta approves both.
  enquiryReceived: "vwb_enquiry_received_v1",
  teamEnquiry: "vwb_team_enquiry_v1",
  // A sales or service IVR call nobody answered. Sent only once Admin → Settings → WhatsApp "Missed-call alerts" is
  // ticked, after Meta approves it.
  teamMissedCall: "vwb_team_missed_call_v1",
} as const;

/**
 * Names that queued or resent messages may still carry, each with the current template it shares a body with. They
 * are sent under the current name, with their variables in its order. None yet: add an entry when a template is
 * replaced by a _v2 while messages under the old name may still be queued.
 */
const RETIRED_TEMPLATES: Record<string, string> = {};

/** The template a message is sent as: its own name, or the current one for a retired name. */
export function currentTemplate(template: string) {
  return RETIRED_TEMPLATES[template] ?? template;
}

/** The dealership's name in every template. Baked into the approved wording: a change needs new _v2 templates. */
const DEALER = "Volkswagen Bhubaneswar";

export function templateDefinitions(ctx: TemplateContext): TemplateDefinition[] {
  const intl = (n: string) => `+${toWhatsAppNumber(n) ?? n.replace(/\D/g, "")}`;
  const openLead: TemplateButton = {
    type: "URL",
    text: "Open lead",
    url: `${ctx.siteUrl}/admin/leads/{{1}}`,
    example: `${ctx.siteUrl}/admin/leads/0b7f2c3e-4d5a-4e6f-8a9b-1c2d3e4f5a6b`,
  };
  return [
    {
      name: TEMPLATE_NAMES.testDriveReceived,
      body:
        `Hello {{customer_name}},\n\nThank you for your interest in Volkswagen at ${DEALER}.\n\n` +
        "We have received your test drive request for the {{vehicle}} at {{showroom}}. Your reference is {{lead_id}}.\n\n" +
        `Our sales team will call you shortly to confirm your preferred date and time.\n\nTeam ${DEALER}`,
      footer: `${DEALER}, authorised Volkswagen dealer`,
      buttons: [{ type: "PHONE_NUMBER", text: "Call the showroom", phone_number: intl(ctx.salesPhone) }],
      examples: { customer_name: "Rahul Das", vehicle: "Volkswagen Taigun", showroom: "Volkswagen Showroom, Pahal", lead_id: "VWB-S-2612-0042" },
    },
    {
      name: TEMPLATE_NAMES.serviceReceived,
      body:
        `Hello {{customer_name}},\n\nThank you for choosing ${DEALER} for your Volkswagen service.\n\n` +
        "We have received your service appointment request.\nVehicle: {{vehicle}}\nWorkshop: {{workshop}}\nService: {{service_type}}\nReference: {{lead_id}}\n\n" +
        `Our service team will call you shortly to confirm your appointment.\n\nTeam ${DEALER}`,
      footer: `${DEALER}, authorised Volkswagen dealer`,
      buttons: [{ type: "PHONE_NUMBER", text: "Call the workshop", phone_number: intl(ctx.servicePhone) }],
      examples: { customer_name: "Priya Mohanty", vehicle: "Volkswagen Virtus", workshop: "Volkswagen Service Centre, Bhanpur", service_type: "Periodic maintenance", lead_id: "VWB-AS-2612-0043" },
    },
    {
      name: TEMPLATE_NAMES.teamTestDrive,
      body:
        `A new test drive enquiry has come in from the ${DEALER} website.\n\n` +
        "Reference: {{lead_id}}\nCustomer name: {{customer_name}}\nMobile number: {{mobile}}\nVehicle of interest: {{vehicle}}\n" +
        "Preferred showroom: {{showroom}}\nPreferred date and time: {{preferred_date}}\nCampaign or source: {{campaign}}\n\n" +
        "Please call the customer to confirm the test drive, then update the lead status in the website admin panel. " +
        "Tap Open lead below to see the full enquiry and its history.",
      buttons: [openLead],
      examples: {
        lead_id: "VWB-S-2612-0042",
        customer_name: "Rahul Das",
        mobile: "+91 94370 12345",
        vehicle: "Volkswagen Taigun",
        showroom: "Volkswagen Showroom, Pahal",
        preferred_date: "8 Dec 2026, Morning",
        campaign: "google / cpc",
      },
    },
    {
      name: TEMPLATE_NAMES.teamService,
      body:
        `A new service enquiry has come in from the ${DEALER} website.\n\n` +
        "Reference: {{lead_id}}\nCustomer name: {{customer_name}}\nMobile number: {{mobile}}\nVehicle model: {{vehicle}}\n" +
        "Preferred workshop: {{workshop}}\nService needed: {{service_type}}\nRegistration number: {{registration}}\nPreferred date: {{preferred_date}}\n\n" +
        "Please call the customer to confirm the service appointment date and time, then update the lead status in the website admin panel. " +
        "Tap Open lead below to see the full enquiry and its history.",
      buttons: [openLead],
      examples: {
        lead_id: "VWB-AS-2612-0043",
        customer_name: "Priya Mohanty",
        mobile: "+91 90400 54321",
        vehicle: "Volkswagen Virtus",
        workshop: "Volkswagen Service Centre, Bhanpur",
        service_type: "Periodic maintenance",
        registration: "OD02AB1234",
        preferred_date: "To be confirmed",
      },
    },
    {
      name: TEMPLATE_NAMES.enquiryReceived,
      body:
        `Hello {{customer_name}},\n\nThank you for contacting ${DEALER}, your authorised Volkswagen dealer.\n\n` +
        "We have received your enquiry.\nEnquiry: {{enquiry}}\nVehicle: {{vehicle}}\nReference: {{lead_id}}\n\n" +
        `Our team will call you shortly.\n\nTeam ${DEALER}`,
      footer: `${DEALER}, authorised Volkswagen dealer`,
      buttons: [{ type: "PHONE_NUMBER", text: "Call the showroom", phone_number: intl(ctx.salesPhone) }],
      examples: { customer_name: "Rahul Das", enquiry: "Price request", vehicle: "Volkswagen Taigun", lead_id: "VWB-S-2612-0044" },
    },
    {
      name: TEMPLATE_NAMES.teamEnquiry,
      body:
        `A new enquiry has come in for the ${DEALER} team.\n\n` +
        "Reference: {{lead_id}}\nCustomer name: {{customer_name}}\nMobile number: {{mobile}}\nEnquiry: {{enquiry}}\n" +
        "Vehicle of interest: {{vehicle}}\nDetails: {{details}}\nCampaign or source: {{campaign}}\n\n" +
        "Please call the customer, then update the lead status in the website admin panel. " +
        "Tap Open lead below to see the full enquiry and its history.",
      buttons: [openLead],
      examples: {
        lead_id: "VWB-S-2612-0044",
        customer_name: "Rahul Das",
        mobile: "+91 94370 12345",
        enquiry: "Price request",
        vehicle: "Volkswagen Taigun",
        details: "What are you looking for?: SUV; Best time to reach you: This week",
        campaign: "Meta Ads · meta_leads_all-models_prospecting_bhubaneswar_2026-12",
      },
    },
    {
      name: TEMPLATE_NAMES.teamMissedCall,
      body:
        `A call to the ${DEALER} {{line}} line was not answered.\n\n` +
        "Caller: {{mobile}}\nCalled at: {{call_time}}\nOption chosen: {{option}}\nLead: {{lead_id}}\n\n" +
        "Please call the customer back, then update the lead in the website admin panel. " +
        "Tap Open lead below to see the lead and its calls.",
      buttons: [openLead],
      examples: {
        line: "sales",
        mobile: "+91 94370 12345",
        call_time: "10 Dec 2026, 11:42 am",
        option: "1, Volkswagen Showroom, Pahal",
        lead_id: "VWB-S-2612-0007",
      },
    },
  ];
}

/**
 * How a template's variables are passed. "named" sends {{customer_name}}-style values; "positional" sends them in
 * order as {{1}}, {{2}}…, for templates made in a provider's builder that only numbers them. A positional
 * template must number its variables in order of first appearance in the body above; positionalBody() gives the
 * exact text. Set by WHATSAPP_TEMPLATE_PARAMS=positional; named is the default.
 */
export type TemplateParamFormat = "named" | "positional";

export function templateParamFormat(): TemplateParamFormat {
  return process.env.WHATSAPP_TEMPLATE_PARAMS === "positional" ? "positional" : "named";
}

/** A body's variable names in order of first appearance: what {{1}}, {{2}}… stand for in a positional template. */
export function templateVariables(body: string) {
  return [...new Set([...body.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]))];
}

/** The body with its named variables replaced by {{1}}, {{2}}… in order of first appearance. */
export function positionalBody(body: string) {
  const order = templateVariables(body);
  return body.replace(/\{\{(\w+)\}\}/g, (_, name: string) => `{{${order.indexOf(name) + 1}}}`);
}

/**
 * Variable order of a template by name, from its definition (empty for an unknown template). Stored params can't
 * give it: they are jsonb, which doesn't keep key order.
 */
export function variableOrder(template: string) {
  const name = currentTemplate(template);
  const def = templateDefinitions({ salesPhone: "", servicePhone: "", siteUrl: "" }).find((d) => d.name === name);
  return def ? templateVariables(def.body) : [];
}

/** Body of the Cloud API "create message template" request for one definition. */
export function templateCreatePayload(t: TemplateDefinition, format: TemplateParamFormat = templateParamFormat()) {
  const names = templateVariables(t.body);
  const positional = format === "positional";
  return {
    name: t.name,
    language: TEMPLATE_LANGUAGE,
    category: "UTILITY",
    parameter_format: positional ? "POSITIONAL" : "NAMED",
    components: [
      positional
        ? { type: "BODY", text: positionalBody(t.body), example: { body_text: [names.map((n) => t.examples[n])] } }
        : { type: "BODY", text: t.body, example: { body_text_named_params: names.map((n) => ({ param_name: n, example: t.examples[n] })) } },
      ...(t.footer ? [{ type: "FOOTER", text: t.footer }] : []),
      {
        type: "BUTTONS",
        buttons: t.buttons.map((b) => (b.type === "URL" ? { type: "URL", text: b.text, url: b.url, ...(b.example ? { example: [b.example] } : {}) } : b)),
      },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Building a message for a lead                                       */
/* ------------------------------------------------------------------ */

export type TemplateMessage = { template: string; params: Record<string, string>; buttonParam?: string };

type LeadFields = Pick<
  Lead,
  | "id"
  | "leadCode"
  | "enquiryType"
  | "name"
  | "phone"
  | "vehicleName"
  | "locationName"
  | "preferredDate"
  | "preferredTime"
  | "serviceType"
  | "registrationNumber"
  | "message"
  | "campaignName"
  | "utmSource"
  | "utmMedium"
  | "utmCampaign"
  | "gclid"
  | "fbclid"
  | "referrer"
>;

/**
 * Meta rejects values with line breaks, tabs or long runs of spaces, and every value must be non-empty,
 * so customer-typed text is flattened to one line and blanks get a fallback.
 */
export function cleanParam(value: string | null | undefined, fallback: string, max = 120) {
  const flat = (value ?? "").replace(/\s+/g, " ").trim();
  return (flat || fallback).slice(0, max).trim();
}

/** 10-digit Indian mobile (or 91/0-prefixed) → 91XXXXXXXXXX, the format WhatsApp expects. */
export function toWhatsAppNumber(input: string) {
  const digits = input.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? `91${digits}` : null;
}

/** 91XXXXXXXXXX from a webhook → the 10 digits stored on leads. */
export function fromWhatsAppNumber(waId: string) {
  const digits = waId.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

export function displayMobile(tenDigits: string) {
  return /^\d{10}$/.test(tenDigits) ? `+91 ${tenDigits.slice(0, 5)} ${tenDigits.slice(5)}` : tenDigits;
}

function preferredWhen(date: string | null, time: string | null) {
  const d = date ? formatDate(date) : "";
  if (d && time) return `${d}, ${time}`;
  if (d) return d;
  if (time) return `${time}, date to be confirmed`;
  return "To be confirmed";
}

function campaign(l: LeadFields) {
  const platform = adPlatform({ utm_source: l.utmSource, utm_medium: l.utmMedium, gclid: l.gclid, fbclid: l.fbclid });
  if (platform) return [AD_PLATFORM_LABELS[platform], l.utmCampaign].filter(Boolean).join(" · ");
  if (l.utmSource) return [l.utmSource, l.utmMedium].filter(Boolean).join(" / ");
  if (l.campaignName) return l.campaignName;
  if (l.fbclid) return "Facebook / Instagram";
  if (l.referrer) {
    try {
      return new URL(l.referrer).hostname.replace(/^www\./, "");
    } catch {
      return "Referral";
    }
  }
  return "Direct";
}

/** What the enquiry templates call the enquiry type ("Price request", "Das WeltAuto (pre-owned)"…). */
const enquiryLabel = (l: LeadFields) => cleanParam(LEAD_TYPE_LABELS[l.enquiryType], "Enquiry", 40);

/**
 * The confirmation sent to the customer, or null when there is none to send. Enquiry types other than test drives
 * and service use the enquiry template, only with `enquiryTemplates` (the WhatsApp setting, ticked once approved).
 */
export function customerMessage(l: LeadFields, { enquiryTemplates = false } = {}): TemplateMessage | null {
  const name = cleanParam(l.name, "there", 60);
  if (l.enquiryType === "test_drive") {
    return {
      template: TEMPLATE_NAMES.testDriveReceived,
      params: {
        customer_name: name,
        vehicle: cleanParam(l.vehicleName, "car you selected"),
        showroom: cleanParam(l.locationName, "our showroom"),
        lead_id: l.leadCode,
      },
    };
  }
  if (l.enquiryType === "service") {
    return {
      template: TEMPLATE_NAMES.serviceReceived,
      params: {
        customer_name: name,
        vehicle: cleanParam(l.vehicleName, "Not specified"),
        workshop: cleanParam(l.locationName, "To be confirmed"),
        service_type: cleanParam(l.serviceType, "To be discussed"),
        lead_id: l.leadCode,
      },
    };
  }
  if (enquiryTemplates) {
    return {
      template: TEMPLATE_NAMES.enquiryReceived,
      params: {
        customer_name: name,
        enquiry: enquiryLabel(l),
        vehicle: cleanParam(l.vehicleName, "To be discussed"),
        lead_id: l.leadCode,
      },
    };
  }
  return null;
}

/** The team alert for an unanswered IVR call, filed under `lead`. */
export function missedCallMessage(
  call: { line: "sales" | "service"; callerPhone: string; startedAt: Date; menuKey: string | null; locationName: string | null },
  lead: Pick<Lead, "id" | "leadCode">,
): TemplateMessage {
  const when = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(call.startedAt);
  const option = [call.menuKey, call.locationName].filter(Boolean).join(", ");
  return {
    template: TEMPLATE_NAMES.teamMissedCall,
    params: {
      line: call.line,
      mobile: displayMobile(call.callerPhone),
      call_time: cleanParam(when, "Just now", 40),
      option: cleanParam(option, "None chosen", 80),
      lead_id: lead.leadCode,
    },
    buttonParam: lead.id,
  };
}

/** The lead alert for the sales or service team, or null when there is none to send (see customerMessage). */
export function teamMessage(l: LeadFields, { repeat = false, enquiryTemplates = false } = {}): TemplateMessage | null {
  const leadId = repeat ? `${l.leadCode}, repeat enquiry` : l.leadCode;
  const common = {
    lead_id: leadId,
    customer_name: cleanParam(l.name, "Not given", 60),
    mobile: displayMobile(l.phone),
    vehicle: cleanParam(l.vehicleName, "Not specified"),
  };
  if (l.enquiryType === "test_drive") {
    return {
      template: TEMPLATE_NAMES.teamTestDrive,
      params: {
        ...common,
        showroom: cleanParam(l.locationName, "Not specified"),
        preferred_date: preferredWhen(l.preferredDate, l.preferredTime),
        campaign: cleanParam(campaign(l), "Direct"),
      },
      buttonParam: l.id,
    };
  }
  if (l.enquiryType === "service") {
    return {
      template: TEMPLATE_NAMES.teamService,
      params: {
        ...common,
        workshop: cleanParam(l.locationName, "Not specified"),
        service_type: cleanParam(l.serviceType, "Not specified"),
        registration: cleanParam(l.registrationNumber, "Not given", 20),
        preferred_date: preferredWhen(l.preferredDate, null),
      },
      buttonParam: l.id,
    };
  }
  if (enquiryTemplates) {
    return {
      template: TEMPLATE_NAMES.teamEnquiry,
      params: {
        ...common,
        enquiry: enquiryLabel(l),
        // One line per answer in the lead; "; " keeps them apart once flattened to the single line Meta allows.
        details: cleanParam(l.message?.replace(/\s*\n+\s*/g, "; "), "None given", 200),
        campaign: cleanParam(campaign(l), "Direct"),
      },
      buttonParam: l.id,
    };
  }
  return null;
}
