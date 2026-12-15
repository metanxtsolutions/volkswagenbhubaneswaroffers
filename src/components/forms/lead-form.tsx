"use client";

import { CheckCircle2, Loader2, Plus } from "lucide-react";
import { SERVICE_TYPES } from "@/lib/leads/options";
import Script from "next/script";
import { useActionState, useEffect, useRef } from "react";
import type { LeadType } from "@/db/schema";
import { submitLead } from "@/lib/leads/actions";
import type { LeadFormState } from "@/lib/leads/schema";
import { readAttribution, trackEvent, trackLead } from "@/lib/tracking";
import { cn } from "@/lib/utils";

export type FormOptions = {
  vehicles: { slug: string; name: string; isElectric: boolean }[];
  locations: { slug: string; name: string; type: string }[];
};

type FieldKey = "email" | "vehicle" | "location" | "date" | "time" | "message" | "registration" | "serviceType";


const TIME_SLOTS = ["Morning", "Afternoon", "Evening"];

/** Fields the team can collect on the follow-up call; they sit under "Add details" so the form starts short. */
const EXTRA_FIELDS: { key: FieldKey; input: string; name: string }[] = [
  { key: "email", input: "email", name: "email" },
  { key: "registration", input: "registrationNumber", name: "registration no." },
  { key: "date", input: "preferredDate", name: "date" },
  { key: "time", input: "preferredTime", name: "time" },
  { key: "message", input: "message", name: "message" },
];

type Props = {
  enquiryType: LeadType;
  options: FormOptions;
  fields?: FieldKey[];
  defaultVehicle?: string;
  defaultLocation?: string;
  offerSlug?: string;
  formId: string;
  submitLabel?: string;
  tone?: "light" | "dark";
  vehicleFilter?: "electric";
  locationFilter?: "showroom" | "workshop";
  messagePlaceholder?: string;
  /** Shows the message box up front rather than under "Add details", for forms where the message is the point. */
  openMessage?: boolean;
  className?: string;
};

const SUCCESS_COPY: Record<string, string> = {
  test_drive: "Your test drive request is in. Our team will call you to confirm the slot.",
  service: "Your service request is in. Our service advisor will call you to confirm the appointment.",
  callback: "Thank you. A member of our team will call you back shortly.",
  price_request: "Thank you. Our sales team will call you with current prices and offers.",
  finance: "Thank you. Our team will call you to discuss loan options for your new TATA.",
  exchange: "Thank you. Our team will call you to arrange an evaluation of your car.",
  insurance: "Thank you. Our team will call you about your car insurance.",
  accessories: "Thank you. Our team will call you about the accessories for your car.",
};

export function LeadForm({
  enquiryType,
  options,
  fields = ["email", "vehicle", "message"],
  defaultVehicle,
  defaultLocation,
  offerSlug,
  formId,
  submitLabel = "Submit",
  tone = "light",
  vehicleFilter,
  locationFilter,
  messagePlaceholder,
  openMessage = false,
  className,
}: Props) {
  const [state, action, pending] = useActionState<LeadFormState, FormData>(submitLead, { status: "idle" });
  const startedAt = useRef(0);
  const metaRef = useRef<HTMLDivElement>(null);
  const tracked = useRef<string | null>(null);
  const started = useRef(false);
  const turnstileKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (state.status === "success" && tracked.current !== state.leadCode) {
      tracked.current = state.leadCode;
      trackLead(state.enquiryType, { leadCode: state.leadCode, vehicle: state.vehicleName, page: window.location.pathname });
    }
    if (state.status === "error") {
      trackEvent("form_error", { form_id: formId, lead_type: enquiryType, fields: Object.keys(state.fieldErrors ?? {}).join(",") || "server" });
    }
  }, [state, formId, enquiryType]);

  const formStart = () => {
    if (started.current) return;
    started.current = true;
    trackEvent("form_start", { form_id: formId, lead_type: enquiryType, page: window.location.pathname });
  };

  /** Fills hidden metadata fields right before the form is submitted. */
  const stampMeta = () => {
    const box = metaRef.current;
    if (!box) return;
    const set = (name: string, value: string) => {
      const el = box.querySelector<HTMLInputElement>(`input[name="${name}"]`);
      if (el) el.value = value;
    };
    set("sourcePage", window.location.pathname);
    set("started_at", String(startedAt.current));
    set("attribution", readAttribution());
    trackEvent("form_submit", { form_id: formId, lead_type: enquiryType, page: window.location.pathname });
  };

  const setMinToday = (el: HTMLInputElement) => {
    const d = new Date();
    el.min = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };

  const dark = tone === "dark";
  const vehicles = vehicleFilter === "electric" ? options.vehicles.filter((v) => v.isElectric) : options.vehicles;
  const locations = locationFilter
    ? options.locations.filter((l) => l.type === locationFilter || l.type === "showroom_workshop")
    : options.locations;
  const err = state.status === "error" ? state.fieldErrors ?? {} : {};
  const v = state.status === "error" ? state.values ?? {} : {};
  const show = (f: FieldKey) => fields.includes(f);
  const extra = EXTRA_FIELDS.filter((f) => show(f.key) && !(openMessage && f.key === "message"));
  const extraOpen = extra.some((f) => err[f.input] || v[f.input]);

  if (state.status === "success") {
    return (
      <div role="status" className={cn("rounded-[var(--radius-card)] p-6 sm:p-8", dark ? "bg-white/5 text-white" : "bg-mist text-ink", className)}>
        <CheckCircle2 className="size-10 text-success" aria-hidden />
        <h3 className="mt-4 text-2xl font-extrabold">Thank you!</h3>
        <p className={cn("mt-2 text-sm leading-6", dark ? "text-white/70" : "text-muted")}>
          {SUCCESS_COPY[state.enquiryType] ?? "We have received your enquiry and will get in touch shortly."}
        </p>
        {state.leadCode !== "OSL-RECEIVED" && (
          <p className="mt-4 text-sm">
            Reference: <strong className="font-display tracking-wide">{state.leadCode}</strong>
          </p>
        )}
        {state.whatsappUrl && (
          <a
            href={state.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-whatsapp px-6 text-[13px] font-bold text-[#073b1d]"
          >
            Continue on WhatsApp
          </a>
        )}
      </div>
    );
  }

  const label = cn("mb-1.5 block text-[12px] font-semibold tracking-wide", dark ? "text-white/70" : "text-ink/70");
  const input = cn(
    // 16px on phones: iOS zooms the page into any field smaller than that when it is tapped.
    "block h-12 w-full rounded-xl border px-4 text-base transition-colors outline-none sm:text-[15px]",
    dark
      ? "border-white/15 bg-white/5 text-white placeholder:text-white/35 focus:border-tata-bright"
      : "border-line bg-white text-ink placeholder:text-ink/35 focus:border-tata",
  );
  const errCls = "mt-1 text-xs font-medium text-[#ff6b5e]";
  const fieldError = (k: string) => (err[k] ? <p id={`${formId}-${k}-err`} className={errCls}>{err[k]}</p> : null);
  const aria = (k: string) => (err[k] ? { "aria-invalid": true, "aria-describedby": `${formId}-${k}-err` } : {});

  const messageBox = (
    <div>
      <label htmlFor={`${formId}-msg`} className={label}>{enquiryType === "service" ? "Describe the work needed" : "Message"}</label>
      <textarea
        id={`${formId}-msg`}
        name="message"
        defaultValue={v.message}
        rows={3}
        maxLength={1000}
        className={cn(input, "h-auto py-3")}
        placeholder={messagePlaceholder ?? "Anything we should know?"}
      />
    </div>
  );

  return (
    <form action={action} onFocusCapture={formStart} className={cn("grid gap-4", className)} noValidate>
      {turnstileKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />}
      <input type="hidden" name="enquiryType" value={enquiryType} />
      <input type="hidden" name="formId" value={formId} />
      <div ref={metaRef} hidden>
        <input type="hidden" name="sourcePage" defaultValue="" />
        <input type="hidden" name="started_at" defaultValue="" />
        <input type="hidden" name="attribution" defaultValue="" />
      </div>
      {offerSlug && <input type="hidden" name="offerSlug" value={offerSlug} />}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Company website
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${formId}-name`} className={label}>Full name *</label>
          <input id={`${formId}-name`} name="name" defaultValue={v.name} autoComplete="name" required className={input} placeholder="Your name" {...aria("name")} />
          {fieldError("name")}
        </div>
        <div>
          <label htmlFor={`${formId}-phone`} className={label}>Mobile number *</label>
          <input
            id={`${formId}-phone`}
            name="phone"
            defaultValue={v.phone}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            required
            maxLength={14}
            className={input}
            placeholder="10-digit mobile"
            {...aria("phone")}
          />
          {fieldError("phone")}
        </div>
      </div>

      {(show("vehicle") || show("location")) && (
        <div className={cn("grid gap-4", show("vehicle") && show("location") && "sm:grid-cols-2")}>
          {show("vehicle") && (
            <div>
              <label htmlFor={`${formId}-vehicle`} className={label}>
                {enquiryType === "service" ? "Your vehicle model *" : enquiryType === "test_drive" ? "Preferred vehicle *" : "Interested in"}
              </label>
              <select id={`${formId}-vehicle`} name="vehicleSlug" defaultValue={v.vehicleSlug ?? defaultVehicle ?? ""} className={cn(input, "appearance-none")} {...aria("vehicleSlug")}>
                <option value="">Select a model</option>
                {vehicles.map((v) => (
                  <option key={v.slug} value={v.slug}>{v.name}</option>
                ))}
              </select>
              {fieldError("vehicleSlug")}
            </div>
          )}
          {show("location") && (
            <div>
              <label htmlFor={`${formId}-location`} className={label}>
                {enquiryType === "service" ? "Preferred workshop *" : enquiryType === "test_drive" ? "Preferred showroom *" : "Preferred location"}
              </label>
              <select id={`${formId}-location`} name="locationSlug" defaultValue={v.locationSlug ?? defaultLocation ?? (locations.length === 1 ? locations[0].slug : "")} className={cn(input, "appearance-none")} {...aria("locationSlug")}>
                <option value="">Select a location</option>
                {locations.map((l) => (
                  <option key={l.slug} value={l.slug}>{l.name}</option>
                ))}
              </select>
              {fieldError("locationSlug")}
            </div>
          )}
        </div>
      )}

      {show("serviceType") && (
        <div>
          <label htmlFor={`${formId}-svc`} className={label}>Service requirement</label>
          <select id={`${formId}-svc`} name="serviceType" defaultValue={v.serviceType ?? ""} className={cn(input, "appearance-none")}>
            <option value="">Select a service</option>
            {SERVICE_TYPES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      )}

      {/* Everything the team can ask for on the call stays out of the way, so the form needs only name, mobile and model. */}
      {extra.length > 0 && (
        <details open={extraOpen} className="group">
          <summary className={cn("flex cursor-pointer list-none flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] font-semibold [&::-webkit-details-marker]:hidden", dark ? "text-white/80 hover:text-white" : "text-tata hover:underline")}>
            <Plus className="size-4 transition-transform group-open:rotate-45" aria-hidden />
            <span className="whitespace-nowrap">Add details</span>
            <span className={cn("font-normal", dark ? "text-white/50" : "text-muted")}>(optional: {extra.map((f) => f.name).join(", ")})</span>
          </summary>
          <div className="grid gap-4 pt-4">
            {show("email") && (
              <div>
                <label htmlFor={`${formId}-email`} className={label}>Email</label>
                <input id={`${formId}-email`} name="email" defaultValue={v.email} type="email" autoComplete="email" className={input} placeholder="you@example.com" {...aria("email")} />
                {fieldError("email")}
              </div>
            )}

            {show("registration") && (
              <div>
                <label htmlFor={`${formId}-reg`} className={label}>Registration number</label>
                <input id={`${formId}-reg`} name="registrationNumber" defaultValue={v.registrationNumber} className={cn(input, "uppercase")} placeholder="WB 02 AB 1234" maxLength={16} />
              </div>
            )}

            {(show("date") || show("time")) && (
              <div className="grid gap-4 sm:grid-cols-2">
                {show("date") && (
                  <div>
                    <label htmlFor={`${formId}-date`} className={label}>Preferred date</label>
                    <input id={`${formId}-date`} name="preferredDate" defaultValue={v.preferredDate} type="date" onFocus={(e) => setMinToday(e.currentTarget)} className={input} {...aria("preferredDate")} />
                    {fieldError("preferredDate")}
                  </div>
                )}
                {show("time") && (
                  <div>
                    <label htmlFor={`${formId}-time`} className={label}>Preferred time</label>
                    <select id={`${formId}-time`} name="preferredTime" defaultValue={v.preferredTime ?? ""} className={cn(input, "appearance-none")}>
                      <option value="">Any time</option>
                      {TIME_SLOTS.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {show("message") && !openMessage && messageBox}
          </div>
        </details>
      )}

      {show("message") && openMessage && messageBox}

      {turnstileKey && <div className="cf-turnstile" data-sitekey={turnstileKey} data-theme={dark ? "dark" : "light"} />}

      <label className={cn("flex items-start gap-3 text-xs leading-5", dark ? "text-white/60" : "text-muted")}>
        <input type="checkbox" name="consent" required defaultChecked={v.consent === "on"} className="mt-0.5 size-4 shrink-0 accent-tata" {...aria("consent")} />
        {/* Saved with each lead as CONSENT_WORDING (lib/leads/schema.ts): bump that version when this text changes. */}
        <span>
          I agree that OSL Future may contact me by call, SMS, WhatsApp or email about this enquiry, as described in the{" "}
          <a href="/privacy-policy" className="underline underline-offset-2">privacy policy</a>.
        </span>
      </label>
      {fieldError("consent")}

      {state.status === "error" && (
        <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        onClick={stampMeta}
        className={cn(
          "font-display mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[14px] font-bold tracking-wide text-white transition-all disabled:opacity-70",
          enquiryType === "ev_enquiry" ? "bg-ev-strong hover:bg-[#006b63]" : "bg-tata hover:bg-[#1a468f]",
        )}
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {pending ? "Sending…" : submitLabel}
      </button>
    </form>
  );
}
