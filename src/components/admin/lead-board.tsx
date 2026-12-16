"use client";

import { Check, Loader2, MessageSquarePlus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveLeadRow } from "@/lib/admin/actions/lead-work";
import type { LeadRow } from "@/lib/admin/lead-rows";
import { NOTIFICATION_STATUS_LABELS } from "@/lib/format";
import type { LeadSegment } from "@/lib/leads/segment";
import { addDays, FOLLOW_UP_SHORTCUTS, followUpState, QUICK_REMARKS, SEGMENT_STATUSES, statusLabel, STATUS_TONES, type StatusTone } from "@/lib/leads/status";
import { cn } from "@/lib/utils";

export type OwnerOption = { name: string; branch: string };

type Props = { rows: LeadRow[]; segment: LeadSegment; team: OwnerOption[]; otherOwners: string[]; today: string };

/** Status select colours, matching the status badges. */
export const TONE_FIELD: Record<StatusTone, string> = {
  neutral: "border-line bg-mist text-ink/80",
  blue: "border-vw-blue/25 bg-vw-blue/10 text-vw-blue",
  green: "border-success/25 bg-[#e6f4ec] text-success",
  amber: "border-[#9a5b00]/25 bg-[#fff4e0] text-[#9a5b00]",
  red: "border-danger/25 bg-[#fdeceb] text-danger",
  teal: "border-[#006b63]/25 bg-[#e3f6f4] text-[#006b63]",
};

const GRID = "xl:grid xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_10.5rem_9.5rem_minmax(0,1.5fr)] xl:items-start xl:gap-3";
const control = "h-9 w-full min-w-0 rounded-lg border px-2 text-sm font-semibold outline-none focus:border-vw-cyan";

/**
 * The leads list as a work queue, like the team's LMS sheet: status, owner and next follow-up save as soon as they are
 * changed, and "Log call" adds a remark. Rows stay in place after a change; reloading applies the filters again.
 */
export function LeadBoard({ rows, segment, team, otherOwners, today }: Props) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className={cn(GRID, "hidden border-b border-line bg-mist/60 px-4 py-3 text-[11px] font-semibold tracking-wide text-muted uppercase")}>
        <span>Customer</span>
        <span>Enquiry</span>
        <span>Status · owner</span>
        <span>Next follow-up</span>
        <span>Last remark</span>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <LeadBoardRow key={`${r.id}:${r.version}`} initial={r} segment={segment} team={team} otherOwners={otherOwners} today={today} />
        ))}
      </ul>
    </div>
  );
}

function LeadBoardRow({ initial, segment, team, otherOwners, today }: { initial: LeadRow } & Omit<Props, "rows">) {
  const [row, setRow] = useState(initial);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logging, setLogging] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(t);
  }, [saved]);

  /** Shows the change at once, then the saved row from the server; puts the old values back if it fails. */
  function save(changes: Parameters<typeof saveLeadRow>[1], optimistic: Partial<LeadRow> = {}, done?: () => void) {
    const before = row;
    setRow((r) => ({ ...r, ...optimistic }));
    setError(null);
    startTransition(async () => {
      const res = await saveLeadRow(row.id, changes).catch(() => ({ ok: false, error: "Not saved: check the connection and try again." }) as const);
      if (res.ok && "row" in res && res.row) {
        setRow((r) => ({ ...res.row!, whatsapp: r.whatsapp }));
        setSaved(true);
        done?.();
      } else {
        setRow(before);
        setError(("error" in res && res.error) || "Not saved.");
      }
    });
  }

  const statuses = SEGMENT_STATUSES[segment].includes(row.status) ? SEGMENT_STATUSES[segment] : [...SEGMENT_STATUSES[segment], row.status];
  const due = followUpState(row.followUpOn, row.status, today);

  return (
    <li className={cn(GRID, "space-y-3 px-4 py-4 xl:space-y-0 xl:py-3", due === "overdue" && "bg-[#fdeceb]/30")}>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <Link href={`/admin/leads/${row.id}`} className="min-w-0 truncate font-semibold hover:text-vw-blue hover:underline">
            {row.name}
          </Link>
          {pending ? (
            <Loader2 className="size-3.5 shrink-0 animate-spin text-muted" aria-label="Saving" />
          ) : saved ? (
            <Check className="size-3.5 shrink-0 text-success" aria-label="Saved" />
          ) : null}
        </div>
        <a href={`tel:+91${row.phone}`} className="text-sm whitespace-nowrap text-ink/80 hover:underline">{row.phone}</a>
        <p className="mt-0.5 text-xs text-muted">
          <Link href={`/admin/leads/${row.id}`} className="font-mono font-semibold text-vw-blue hover:underline">{row.leadCode}</Link> · {row.received}
        </p>
        {error && <p role="alert" className="mt-1 text-xs font-semibold text-danger">{error}</p>}
      </div>

      <div className="min-w-0 text-sm">
        <p className="font-medium">{[row.enquiry, row.vehicleName].filter(Boolean).join(" · ")}</p>
        {row.locationName && <p className="truncate text-xs text-muted">{row.locationName}</p>}
        <p className="truncate text-xs text-muted">
          {row.source}
          {row.whatsapp && ` · WhatsApp ${(NOTIFICATION_STATUS_LABELS[row.whatsapp] ?? row.whatsapp).toLowerCase()}`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 xl:grid-cols-1">
        <select
          aria-label={`Status of ${row.leadCode}`}
          value={row.status}
          disabled={pending}
          onChange={(e) => save({ status: e.target.value }, { status: e.target.value as LeadRow["status"] })}
          className={cn(control, TONE_FIELD[STATUS_TONES[row.status]])}
        >
          {statuses.map((s) => (
            <option key={s} value={s}>{statusLabel(s, segment)}</option>
          ))}
        </select>
        <OwnerSelect
          label={`Owner of ${row.leadCode}`}
          value={row.assignedTo}
          team={team}
          otherOwners={otherOwners}
          disabled={pending}
          onChange={(v) => save({ assignedTo: v }, { assignedTo: v })}
          className={cn(control, "border-line bg-white font-medium", !row.assignedTo && "text-muted")}
        />
      </div>

      <div>
        <DateField
          label={`Next follow-up for ${row.leadCode}`}
          value={row.followUpOn}
          disabled={pending}
          onSave={(v) => save({ followUpOn: v }, { followUpOn: v })}
          className={cn(
            control,
            "border-line bg-white font-medium",
            due === "overdue" && "border-danger/40 text-danger",
            due === "today" && "border-[#9a5b00]/40 text-[#9a5b00]",
          )}
        />
        {due && (
          <p className={cn("mt-1 text-xs font-semibold", due === "overdue" ? "text-danger" : due === "today" ? "text-[#9a5b00]" : "text-muted")}>
            {due === "today" ? "Due today" : daysText(today, row.followUpOn!)}
          </p>
        )}
      </div>

      <div className="min-w-0">
        {row.lastRemark ? (
          <>
            <p className="line-clamp-2 text-sm">{row.lastRemark}</p>
            <p className="mt-0.5 truncate text-xs text-muted">{row.lastRemarkMeta}</p>
          </>
        ) : (
          <p className="text-sm text-muted">No remark yet</p>
        )}
        {!logging && (
          <button
            type="button"
            onClick={() => setLogging(true)}
            className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-vw-blue hover:underline"
          >
            <MessageSquarePlus className="size-3.5" aria-hidden /> Log call
          </button>
        )}
      </div>

      {logging && (
        <LogCallPanel
          segment={segment}
          today={today}
          followUpOn={row.followUpOn}
          pending={pending}
          onCancel={() => setLogging(false)}
          onSave={(remark, followUpOn) => save({ remark, followUpOn }, { followUpOn }, () => setLogging(false))}
        />
      )}
    </li>
  );
}

/** "2 days late" / "in 3 days" for a follow-up date. */
function daysText(today: string, day: string) {
  const n = Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 864e5);
  if (n < 0) return `${-n} day${n === -1 ? "" : "s"} late`;
  return n === 1 ? "Tomorrow" : `In ${n} days`;
}

/** The owner list: the team (Settings → Lead owners) grouped by branch, then names used before the list existed. */
export function OwnerSelect({
  value,
  team,
  otherOwners,
  onChange,
  label,
  className,
  disabled,
  name,
}: {
  value: string | null;
  team: OwnerOption[];
  otherOwners: string[];
  onChange?: (v: string | null) => void;
  label: string;
  className?: string;
  disabled?: boolean;
  name?: string;
}) {
  const branches = [...new Set(team.map((m) => m.branch))];
  const teamNames = new Set(team.map((m) => m.name));
  const others = [...new Set([...otherOwners, ...(value ? [value] : [])])].filter((n) => !teamNames.has(n));
  return (
    <select
      aria-label={label}
      name={name}
      value={onChange ? value ?? "" : undefined}
      defaultValue={onChange ? undefined : value ?? ""}
      disabled={disabled}
      onChange={onChange && ((e) => onChange(e.target.value || null))}
      className={className}
    >
      <option value="">No owner</option>
      {branches.map((b) => (
        <optgroup key={b} label={b || "Team"}>
          {team.filter((m) => m.branch === b).map((m) => (
            <option key={m.name} value={m.name}>{m.name}</option>
          ))}
        </optgroup>
      ))}
      {others.length > 0 && (
        <optgroup label={team.length ? "Other names" : "Owners"}>
          {others.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </optgroup>
      )}
    </select>
  );
}

/**
 * A date that saves once it is complete: typing a year digit by digit passes through dates like 0002, so the save waits
 * until typing pauses or the field is left, and only for years 2020–2100.
 */
function DateField({ value, onSave, label, className, disabled }: { value: string | null; onSave: (v: string | null) => void; label: string; className?: string; disabled?: boolean }) {
  const [draft, setDraft] = useState(value ?? "");
  // A date saved elsewhere (Log call, or a failed save put back) replaces what the field shows.
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    setDraft(value ?? "");
  }
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flush = (v: string) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const next = v || null;
    if (next === (value ?? null)) return;
    if (next && !/^20[2-9]\d-\d{2}-\d{2}$/.test(next)) return;
    onSave(next);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return (
    <input
      type="date"
      aria-label={label}
      value={draft}
      disabled={disabled}
      onChange={(e) => {
        const v = e.target.value;
        setDraft(v);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => flush(v), 900);
      }}
      onBlur={(e) => flush(e.target.value)}
      className={className}
    />
  );
}

/** "Log call" under a row: the call's remark and the next follow-up, saved together. */
function LogCallPanel({
  segment,
  today,
  followUpOn,
  pending,
  onCancel,
  onSave,
}: {
  segment: LeadSegment;
  today: string;
  followUpOn: string | null;
  pending: boolean;
  onCancel: () => void;
  onSave: (remark: string, followUpOn: string | null) => void;
}) {
  const [remark, setRemark] = useState("");
  const [next, setNext] = useState(followUpOn ?? "");
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const submit = () => remark.trim() && onSave(remark.trim(), next || null);
  return (
    <div className="rounded-xl border border-vw-blue/20 bg-vw-blue/5 p-3 xl:col-span-5">
      <div className="flex flex-wrap gap-1.5">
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
        ref={ref}
        rows={2}
        value={remark}
        onChange={(e) => setRemark(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
          if (e.key === "Escape") onCancel();
        }}
        placeholder="What happened on the call?"
        aria-label="Remark"
        className="mt-2 block w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-vw-cyan"
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-ink/70">Next follow-up</span>
        <input
          type="date"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          aria-label="Next follow-up"
          className="h-8 rounded-lg border border-line bg-white px-2 text-xs"
        />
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
          <button type="button" onClick={() => setNext("")} className="text-xs font-medium text-muted hover:text-ink">
            No date
          </button>
        )}
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={onCancel} className="inline-flex h-8 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-muted hover:text-ink">
            <X className="size-3.5" aria-hidden /> Cancel
          </button>
          <button
            type="button"
            disabled={pending || !remark.trim()}
            onClick={submit}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-vw-blue px-3 text-xs font-semibold text-white disabled:opacity-50"
          >
            {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden />} Save remark
          </button>
        </div>
      </div>
    </div>
  );
}
