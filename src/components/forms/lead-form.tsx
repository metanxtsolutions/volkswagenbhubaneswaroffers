"use client";

import { CheckCircle2, Loader2, Plus } from "lucide-react";
import { SERVICE_TYPES, SPAM_TRAP_CODE, USED_CAR_BUDGETS, USED_CAR_INTENTS, usedCarYears, type UsedCarIntent } from "@/lib/leads/options";
import { BRAND } from "@/lib/brand";
import Script from "next/script";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import type { LeadType } from "@/db/schema";
import { submitLead } from "@/lib/leads/actions";
import type { LeadFormState } from "@/lib/leads/schema";
import { readAttribution, trackEvent, trackLead } from "@/lib/tracking";
import { cn } from "@/lib/utils";

export type FormOptions = {
  vehicles: { slug: string; name: string; isElectric?: boolean }[];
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
  /** @deprecated Ignored: every model is offered. Kept so older callers still compile; remove it from callers. */
  vehicleFilter?: "electric";
  locationFilter?: "showroom" | "workshop";
  messagePlaceholder?: string;
  /** Shows the message box up front rather than under "Add details", for forms where the message is the point. */
  openMessage?: boolean;
  /** Das WeltAuto (used_car) forms: start on buying or selling. The visitor can still switch. */
  usedCarIntent?: UsedCarIntent;
  className?: string;
};

const SUCCESS_COPY: Record<string, string> = {
  test_drive: "Your test drive request is in. Our team will call you to confirm the slot.",
  service: "Your service request is in. Our service advisor will call you to confirm the appointment.",
  callback: "Thank you. A member of our team will call you back shortly.",
  price_request: "Thank you. Our sales team will call you with current prices and offers.",
  finance: "Thank you. Our team will call you to discuss loan options for your new Volkswagen.",
  exchange: "Thank you. Our team will call you to arrange an evaluation of your car.",
  insurance: "Thank you. Our team will call you about your car insurance.",
  accessories: "Thank you. Our team will call you about the accessories for your car.",
  used_car: "Thank you. Our Das WeltAuto team will call you about your pre-owned car enquiry.",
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
  locationFilter,
  messagePlaceholder,
  openMessage = false,
  usedCarIntent,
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
  const vehicles = options.vehicles;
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
        <h3 className="font-display mt-4 text-2xl font-normal">Thank you!</h3>
        <p className={cn("mt-2 text-sm leading-6", dark ? "text-white/70" : "text-muted")}>
          {SUCCESS_COPY[state.enquiryType] ?? "We have received your enquiry and will get in touch shortly."}
        </p>
        {state.leadCode !== SPAM_TRAP_CODE && (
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
      ? "border-white/15 bg-white/5 text-white placeholder:text-white/35 focus:border-vw-cyan"
      : "border-line bg-white text-ink placeholder:text-ink/35 focus:border-vw-cyan",
  );
  const errCls = "mt-1 text-xs font-medium text-[#ff6b5e]";
  const fieldError = (k: string) => (err[k] ? <p id={`${formId}-${k}-err`} className={errCls}>{err[k]}</p> : null);
  const aria = (k: string) => (err[k] ? { "aria-invalid": true, "aria-describedby": `${formId}-${k}-err` } : {});

  const messageBox = (
    <div>
      <label htmlFor={`${formId}-msg`} className={label}>{enquiryType === "service" ? "Describe the work needed" : enquiryType === "used_car" ? "Anything else?" : "Message"}</label>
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

      {enquiryType === "used_car" && (
        <UsedCarFields
          formId={formId}
          initialIntent={(v.usedCarIntent as UsedCarIntent | undefined) ?? usedCarIntent}
          values={v}
          label={label}
          input={input}
          dark={dark}
          fieldError={fieldError}
          aria={aria}
        />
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
          <summary className={cn("flex cursor-pointer list-none flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] font-semibold [&::-webkit-details-marker]:hidden", dark ? "text-white/80 hover:text-white" : "text-vw-blue hover:underline")}>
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
                <input id={`${formId}-reg`} name="registrationNumber" defaultValue={v.registrationNumber} className={cn(input, "uppercase")} placeholder="OD 02 AB 1234" maxLength={16} />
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
        <input type="checkbox" name="consent" required defaultChecked={v.consent === "on"} className="mt-0.5 size-4 shrink-0 accent-vw-blue" {...aria("consent")} />
        {/* Saved with each lead as CONSENT_WORDING (lib/leads/schema.ts): bump that version when this text changes. */}
        <span>
          I agree that {BRAND.name} may contact me by call, SMS, WhatsApp or email about this enquiry, as described in the{" "}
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
        className="font-display mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-vw-blue px-7 text-[14px] font-medium tracking-wide text-white transition-colors hover:bg-[#00173d] disabled:opacity-70"
      >
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {pending ? "Sending…" : submitLabel}
      </button>
    </form>
  );
}

type UsedCarFieldsProps = {
  formId: string;
  initialIntent?: UsedCarIntent;
  values: Record<string, string>;
  label: string;
  input: string;
  dark: boolean;
  fieldError: (k: string) => ReactNode;
  aria: (k: string) => Record<string, unknown>;
};

/** Das WeltAuto: buy (budget and preferred model) or sell (the car's model and year, for a valuation). */
function UsedCarFields({ formId, initialIntent, values, label, input, dark, fieldError, aria }: UsedCarFieldsProps) {
  const [intent, setIntent] = useState<UsedCarIntent | undefined>(initialIntent);
  const years = usedCarYears();
  return (
    <>
      <fieldset {...aria("usedCarIntent")}>
        <legend className={label}>I want to *</legend>
        <div className="grid grid-cols-2 gap-3">
          {USED_CAR_INTENTS.map((i) => (
            <label
              key={i.value}
              className={cn(
                "flex h-12 cursor-pointer items-center justify-center rounded-full border px-4 text-sm font-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-vw-cyan",
                intent === i.value
                  ? "border-vw-blue bg-vw-blue text-white"
                  : dark
                    ? "border-white/15 text-white hover:border-white/40"
                    : "border-line text-ink hover:border-vw-blue",
              )}
            >
              <input type="radio" name="usedCarIntent" value={i.value} checked={intent === i.value} onChange={() => setIntent(i.value)} className="sr-only" />
              {i.label}
            </label>
          ))}
        </div>
        {fieldError("usedCarIntent")}
      </fieldset>

      {intent === "sell" && (
        <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
          <div>
            <label htmlFor={`${formId}-car-model`} className={label}>Make and model of your car *</label>
            <input id={`${formId}-car-model`} name="carModel" defaultValue={values.carModel} maxLength={80} className={input} placeholder="e.g. Volkswagen Polo" {...aria("carModel")} />
            {fieldError("carModel")}
          </div>
          <div>
            <label htmlFor={`${formId}-car-year`} className={label}>Year</label>
            <select id={`${formId}-car-year`} name="carYear" defaultValue={values.carYear ?? ""} className={cn(input, "appearance-none")} {...aria("carYear")}>
              <option value="">Select</option>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            {fieldError("carYear")}
          </div>
        </div>
      )}

      {intent === "buy" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${formId}-budget`} className={label}>Budget</label>
            <select id={`${formId}-budget`} name="budget" defaultValue={values.budget ?? ""} className={cn(input, "appearance-none")}>
              <option value="">Select a budget</option>
              {USED_CAR_BUDGETS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${formId}-car-model`} className={label}>Preferred model</label>
            <input id={`${formId}-car-model`} name="carModel" defaultValue={values.carModel} maxLength={80} className={input} placeholder="e.g. Polo, Taigun" />
          </div>
        </div>
      )}
    </>
  );
}
