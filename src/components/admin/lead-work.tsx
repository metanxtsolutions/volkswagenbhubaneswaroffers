"use client";

import { Loader2, Pencil } from "lucide-react";
import { startTransition, useActionState, useEffect, useState, type ReactNode } from "react";
import type { LeadStatus } from "@/db/schema";
import { logLeadCall, saveLeadDetails } from "@/lib/admin/actions/lead-work";
import { FUEL_TYPES, SERVICE_TYPES, USED_CAR_INTENTS } from "@/lib/leads/options";
import type { LeadSegment } from "@/lib/leads/segment";
import { addDays, FOLLOW_UP_SHORTCUTS, QUICK_REMARKS, SEGMENT_STATUSES, statusLabel, STATUS_TONES, VISIT_LABELS } from "@/lib/leads/status";
import { cn } from "@/lib/utils";
import { OwnerSelect, TONE_FIELD, type OwnerOption } from "./lead-board";

type ActionState = { ok?: boolean; error?: string; message?: string; at?: number };

const input = "block w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-vw-cyan";
const label = "mb-1.5 block text-[13px] font-semibold text-ink/80";

function SaveBar({ state, pending, children }: { state: ActionState; pending: boolean; children: ReactNode }) {
  const [dismissed, setDismissed] = useState<number | undefined>();
  useEffect(() => {
    if (!state.at) return;
    const t = setTimeout(() => setDismissed(state.at), 4000);
    return () => clearTimeout(t);
  }, [state.at]);
  const shown = Boolean(state.at && state.at !== dismissed);
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <p role="status" className={cn("mr-auto text-sm font-semibold", shown ? "opacity-100" : "opacity-0", state.ok ? "text-success" : "text-danger")}>
        {state.ok ? state.message : state.error}
      </p>
      <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-lg bg-vw-blue px-5 text-sm font-semibold text-white hover:bg-[#00173d] disabled:opacity-60">
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {children}
      </button>
    </div>
  );
}

/**
 * Lead page "Log a call": what the team updates after every call, as in the LMS sheet: the status, the owner, the next
 * follow-up, the test drive or service date, and a remark. All saved together as one Activity entry.
 */
export function LeadWorkPanel({
  id,
  segment,
  status: initialStatus,
  assignedTo,
  followUpOn,
  visitOn,
  team,
  otherOwners,
  today,
}: {
  id: string;
  segment: LeadSegment;
  status: LeadStatus;
  assignedTo: string | null;
  followUpOn: string | null;
  visitOn: string | null;
  team: OwnerOption[];
  otherOwners: string[];
  today: string;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [next, setNext] = useState(followUpOn ?? "");
  // Every field is controlled: React resets uncontrolled fields after a form action, which would show stale values.
  const [owner, setOwner] = useState(assignedTo);
  const [visit, setVisit] = useState(visitOn ?? "");
  const [remark, setRemark] = useState("");
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = await logLeadCall(prev, fd);
    if (r.ok) setRemark(""); // ready for the next call
    return r;
  }, {});
  const statuses = SEGMENT_STATUSES[segment].includes(initialStatus) ? SEGMENT_STATUSES[segment] : [...SEGMENT_STATUSES[segment], initialStatus];

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="id" value={id} />
      <fieldset>
        <legend className={label}>Status</legend>
        <div className="flex flex-wrap gap-1.5">
          {statuses.map((s) => (
            <label
              key={s}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold has-focus-visible:ring-2 has-focus-visible:ring-vw-cyan/40",
                status === s ? TONE_FIELD[STATUS_TONES[s]] : "border-line bg-white text-ink/70 hover:border-ink/30",
                status === s && "ring-1 ring-current",
              )}
            >
              <input type="radio" name="status" value={s} checked={status === s} onChange={() => setStatus(s)} className="sr-only" />
              {statusLabel(s, segment)}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="lead-remark" className={label}>Remark</label>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {QUICK_REMARKS[segment].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setRemark((r) => (r.trim() ? `${r.trim()}, ${q.toLowerCase()}` : q))}
              className="rounded-full border border-line bg-white px-2.5 py-1 text-xs font-medium hover:border-vw-blue hover:text-vw-blue"
            >
              {q}
            </button>
          ))}
        </div>
        <textarea
          id="lead-remark"
          name="remark"
          rows={3}
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          placeholder="What happened on the call? Next step?"
          className={cn(input, "leading-6")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lead-follow-up" className={label}>Next follow-up</label>
          <input id="lead-follow-up" type="date" name="followUpOn" value={next} onChange={(e) => setNext(e.target.value)} className={input} />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {FOLLOW_UP_SHORTCUTS.map((s) => {
              const day = addDays(today, s.days);
              return (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setNext(day)}
                  className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", next === day ? "border-vw-blue bg-vw-blue text-white" : "border-line bg-white hover:border-vw-blue")}
                >
                  {s.label}
                </button>
              );
            })}
            {next && (
              <button type="button" onClick={() => setNext("")} className="px-1 text-xs font-medium text-muted hover:text-ink">
                No date
              </button>
            )}
          </div>
        </div>
        <div className="space-y-4">
          <label className="block">
            <span className={label}>Owner</span>
            <OwnerSelect name="assignedTo" label="Owner" value={owner} onChange={setOwner} team={team} otherOwners={otherOwners} className={cn(input, "pr-8")} />
          </label>
          <label className="block">
            <span className={label}>{VISIT_LABELS[segment]}</span>
            <input type="date" name="visitOn" value={visit} onChange={(e) => setVisit(e.target.value)} className={input} />
          </label>
        </div>
      </div>

      <SaveBar state={state} pending={pending}>Save</SaveBar>
    </form>
  );
}

type Option = { slug: string; name: string };

/**
 * Lead page "Customer & enquiry": shows the details (`children`, rendered on the server) with an Edit button that swaps
 * in a form for what the team learns on the call: name, email, model, variant, location, exchange, registration.
 */
export function LeadDetailsEditor({
  children,
  id,
  segment,
  lead,
  vehicles,
  locations,
}: {
  children: ReactNode;
  id: string;
  segment: LeadSegment;
  lead: {
    name: string;
    email: string | null;
    vehicleSlug: string | null;
    vehicleName: string | null;
    variant: string | null;
    locationSlug: string | null;
    locationName: string | null;
    exchangeCar: boolean | null;
    registrationNumber: string | null;
    serviceType: string | null;
    enquiryType?: string;
  };
  vehicles: Option[];
  locations: Option[];
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = await saveLeadDetails(prev, fd);
    if (r.ok) setEditing(false);
    return r;
  }, {});
  // A model or location no longer in the lists stays selectable so saving doesn't clear it.
  const withCurrent = (list: Option[], slug: string | null, name: string | null) => (slug && !list.some((o) => o.slug === slug) ? [...list, { slug, name: name ?? slug }] : list);
  const sales = segment === "sales";

  return (
    <section className="rounded-2xl border border-line bg-white p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">Customer & enquiry</h2>
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-vw-blue hover:underline">
            <Pencil className="size-3.5" aria-hidden /> Edit
          </button>
        )}
      </div>
      {state.ok && state.message && !editing && <p className="mt-2 text-sm font-semibold text-success">{state.message}</p>}
      <div className="mt-4">
        {!editing ? (
          children
        ) : (
          <form
            // Submitted by hand rather than through `action`, so a failed save keeps what was typed (React resets uncontrolled fields after a form action).
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              startTransition(() => action(fd));
            }}
            className="space-y-4"
          >
            <input type="hidden" name="id" value={id} />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className={label}>Customer name</span>
                <input name="name" required defaultValue={lead.name === "IVR caller" ? "" : lead.name} placeholder="Customer's name" className={input} />
              </label>
              <label className="block">
                <span className={label}>Email</span>
                <input name="email" type="email" defaultValue={lead.email ?? ""} className={input} />
              </label>
              <label className="block">
                <span className={label}>{sales ? "Interested model" : "Car model"}</span>
                <select name="vehicleSlug" defaultValue={lead.vehicleSlug ?? ""} className={cn(input, "pr-8")}>
                  <option value="">Not known</option>
                  {withCurrent(vehicles, lead.vehicleSlug, lead.vehicleName).map((v) => <option key={v.slug} value={v.slug}>{v.name}</option>)}
                </select>
              </label>
              {sales ? (
                <label className="block">
                  <span className={label}>Variant / fuel</span>
                  <input name="variant" list="lead-fuel" defaultValue={lead.variant ?? ""} placeholder="e.g. Creative+ S, Petrol AMT" className={input} />
                  <datalist id="lead-fuel">{FUEL_TYPES.map((f) => <option key={f} value={f} />)}</datalist>
                </label>
              ) : (
                <label className="block">
                  <span className={label}>Registration no.</span>
                  <input name="registrationNumber" defaultValue={lead.registrationNumber ?? ""} placeholder="WB 02 AB 1234" className={cn(input, "uppercase")} />
                </label>
              )}
              <label className="block">
                <span className={label}>{sales ? "Showroom" : "Workshop"}</span>
                <select name="locationSlug" defaultValue={lead.locationSlug ?? ""} className={cn(input, "pr-8")}>
                  <option value="">Not chosen</option>
                  {withCurrent(locations, lead.locationSlug, lead.locationName).map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
                </select>
              </label>
              {sales ? (
                <label className="block">
                  <span className={label}>Exchange car?</span>
                  <select name="exchangeCar" defaultValue={lead.exchangeCar === null ? "" : lead.exchangeCar ? "yes" : "no"} className={cn(input, "pr-8")}>
                    <option value="">Not asked</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </label>
              ) : (
                <label className="block">
                  <span className={label}>{lead.enquiryType === "used_car" ? "Pre-owned requirement" : "Service requirement"}</span>
                  <select name="serviceType" defaultValue={lead.serviceType ?? ""} className={cn(input, "pr-8")}>
                    <option value="">Not known</option>
                    {[...new Set([...(lead.enquiryType === "used_car" ? USED_CAR_INTENTS.map((i) => i.serviceType) : SERVICE_TYPES), ...(lead.serviceType ? [lead.serviceType] : [])])].map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3">
              {state.error && <p role="alert" className="mr-auto text-sm font-semibold text-danger">{state.error}</p>}
              <button type="button" onClick={() => setEditing(false)} className="h-10 rounded-lg px-4 text-sm font-semibold text-muted hover:text-ink">Cancel</button>
              <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-lg bg-vw-blue px-5 text-sm font-semibold text-white disabled:opacity-60">
                {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Save details
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
