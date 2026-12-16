import { Download, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LeadBoard } from "@/components/admin/lead-board";
import { MetaLeadSyncButton } from "@/components/admin/meta-lead-tools";
import { AdminHeader, Empty } from "@/components/admin/ui";
import { NOTIFICATION_STATUSES } from "@/db/schema";
import { toLeadRow } from "@/lib/admin/lead-rows";
import { customerWhatsApp, leadCampaigns, leadOwners, leadSources, listLeads, PAGE_SIZE, parseLeadFilters, segmentCounts, workCounts } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/dal";
import { getLeadTeam, getLocations } from "@/lib/data/public";
import { LEAD_TYPE_LABELS, NOTIFICATION_STATUS_LABELS } from "@/lib/format";
import { AD_PLATFORM_LABELS, AD_PLATFORMS, campaignLabel } from "@/lib/leads/campaign";
import { CHANNEL_LABELS, LEAD_CHANNELS } from "@/lib/leads/channel";
import { metaLeadsConfig } from "@/lib/leads/meta-leads";
import { LEAD_SEGMENTS, leadSegment, SEGMENT_LABELS, SEGMENT_PATHS, SEGMENT_TYPES, type LeadSegment } from "@/lib/leads/segment";
import { FOLLOW_UP_FILTER_LABELS, FOLLOW_UP_FILTERS, istToday, SEGMENT_STATUSES, statusLabel, STATUS_TONES } from "@/lib/leads/status";
import { cn } from "@/lib/utils";

// Filter fields hidden on phones until the "Filters" box is ticked; written out in full so Tailwind finds the classes.
const FOLD = "max-sm:col-span-2 max-sm:hidden max-sm:group-has-[#lead-filters-more:checked]/filters:block";
const FOLD_GRID = "max-sm:col-span-2 max-sm:hidden max-sm:group-has-[#lead-filters-more:checked]/filters:grid";

type SearchParams = Record<string, string | string[] | undefined>;

/** The leads list for one segment: /admin/leads/sales or /admin/leads/after-sales. */
export async function LeadsList({ segment, searchParams }: { segment: LeadSegment; searchParams: Promise<SearchParams> }) {
  await requireAdmin();
  const f = { ...parseLeadFilters(await searchParams), segment };
  const base = SEGMENT_PATHS[segment];
  const qs = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== "page" && k !== "segment").map(([k, v]) => [k, String(v)]));
  // An enquiry type from the other segment (an old link, or one typed in) opens that segment's list instead.
  if (f.type && leadSegment(f.type) !== segment) redirect(`${SEGMENT_PATHS[leadSegment(f.type)]}?${qs}`);

  const [{ rows, total }, counts, work, sources, campaigns, locations, team, usedOwners] = await Promise.all([
    listLeads(f),
    segmentCounts(f),
    workCounts(f),
    leadSources(),
    leadCampaigns(),
    getLocations(),
    getLeadTeam(),
    leadOwners(segment),
  ]);
  if (f.campaign && !campaigns.includes(f.campaign)) campaigns.unshift(f.campaign);
  const whatsapp = await customerWhatsApp(rows.map((r) => r.id));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (p: number) => `${base}?${new URLSearchParams({ ...Object.fromEntries(qs), page: String(p) })}`;
  // The tabs keep every filter but the enquiry type, which belongs to one segment.
  const tabQs = new URLSearchParams(qs);
  tabQs.delete("type");
  const exportHref = (format: "xlsx" | "csv") => `/api/admin/leads/export?${new URLSearchParams({ format, segment, ...Object.fromEntries(qs) })}`;
  const name = SEGMENT_LABELS[segment].toLowerCase();
  // w-full min-w-0 and grid-cols-1 let the fields shrink to a phone screen; a long campaign name would otherwise widen it.
  const sel = "h-10 w-full min-w-0 rounded-lg border border-line bg-white px-3 text-sm";

  const today = istToday();
  const teamOptions = team[segment].map((m) => ({ name: m.name, branch: m.branch }));
  const teamNames = new Set(teamOptions.map((m) => m.name));
  const otherOwners = usedOwners.filter((o) => !teamNames.has(o));
  const statuses = SEGMENT_STATUSES[segment];
  // A work chip replaces the status, follow-up and owner views and keeps every other filter.
  const chipHref = (set: Record<string, string>) => {
    const next = new URLSearchParams(qs);
    for (const k of ["status", "followUp", ...Object.keys(set)]) next.delete(k);
    for (const [k, v] of Object.entries(set)) next.set(k, v);
    return `${base}${next.size ? `?${next}` : ""}`;
  };
  const marketingFiltered = Boolean(f.wa || f.channel || f.source || f.platform || f.campaign);
  const activeFilters = [f.status, f.owner, f.followUp, f.type, f.location, f.from, f.to, marketingFiltered].filter(Boolean).length;
  const chip = (active: boolean, tone?: string) =>
    cn(
      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap",
      active ? "border-ink bg-ink text-white" : cn("border-line bg-white hover:border-ink/40", tone),
    );
  const countCls = (active: boolean) => cn("rounded-full px-1.5 text-[11px]", active ? "bg-white/20" : "bg-mist text-muted");

  return (
    <>
      <AdminHeader
        title={`${SEGMENT_LABELS[segment]} leads`}
        subtitle={`${total} ${name} lead${total === 1 ? "" : "s"} match the current filters`}
        actions={
          <>
            {segment === "sales" && metaLeadsConfig() && <MetaLeadSyncButton />}
            <a href={exportHref("xlsx")} className="inline-flex h-10 items-center gap-2 rounded-lg bg-vw-blue px-4 text-sm font-semibold text-white"><Download className="size-4" /> Excel</a>
            <a href={exportHref("csv")} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold"><Download className="size-4" /> CSV</a>
          </>
        }
      />
      <nav aria-label="Lead segments" className="-mt-4 mb-5 flex gap-1 border-b border-line">
        {LEAD_SEGMENTS.map((s) => (
          <Link
            key={s}
            href={`${SEGMENT_PATHS[s]}${tabQs.size ? `?${tabQs}` : ""}`}
            aria-current={s === segment ? "page" : undefined}
            className={cn("-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold", s === segment ? "border-vw-blue text-ink" : "border-transparent text-muted hover:text-ink")}
          >
            {SEGMENT_LABELS[s]}
            <span className={cn("rounded-full px-2 py-0.5 text-xs", s === segment ? "bg-vw-blue text-white" : "bg-mist text-muted")}>{counts[s]}</span>
          </Link>
        ))}
      </nav>

      <nav aria-label="Work views" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {(() => {
          const allActive = !f.status && !f.followUp && f.owner !== "none";
          return (
            <Link href={chipHref({})} className={chip(allActive)} aria-current={allActive || undefined}>
              All <span className={countCls(allActive)}>{work.all}</span>
            </Link>
          );
        })()}
        <Link href={chipHref({ followUp: "due" })} className={chip(f.followUp === "due", work.due ? "border-danger/30 text-danger" : undefined)}>
          Follow-up due <span className={countCls(f.followUp === "due")}>{work.due}</span>
        </Link>
        <Link href={chipHref({ owner: "none" })} className={chip(f.owner === "none")}>
          No owner <span className={countCls(f.owner === "none")}>{work.unowned}</span>
        </Link>
        <span className="mx-1 w-px shrink-0 self-stretch bg-line" aria-hidden />
        {statuses.map((s) => {
          const active = f.status === s;
          const n = work.byStatus[s] ?? 0;
          return (
            <Link key={s} href={chipHref({ status: s })} className={cn(chip(active), !active && !n && "text-muted")}>
              {!active && <span className={cn("size-2 rounded-full", DOT[STATUS_TONES[s]])} aria-hidden />}
              {statusLabel(s, segment)} <span className={countCls(active)}>{n}</span>
            </Link>
          );
        })}
      </nav>

      {/* On phones only the search box shows until "Filters" is ticked, so the leads start on the first screen. */}
      <form className="group/filters mb-6 rounded-2xl border border-line bg-white p-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <input name="q" defaultValue={f.q} placeholder="Search name, phone, email, Lead ID" className={`${sel} lg:col-span-2`} />
          <label className="flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-ink has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-white sm:hidden">
            <input id="lead-filters-more" type="checkbox" defaultChecked={activeFilters > 0} className="sr-only" />
            <SlidersHorizontal className="size-4" aria-hidden /> Filters{activeFilters ? ` (${activeFilters})` : ""}
          </label>
          <select name="status" defaultValue={f.status ?? ""} className={cn(sel, FOLD)} aria-label="Lead status">
            <option value="">All statuses</option>
            {statuses.map((s) => <option key={s} value={s}>{statusLabel(s, segment)}</option>)}
          </select>
          <select name="owner" defaultValue={f.owner ?? ""} className={cn(sel, FOLD)} aria-label="Owner">
            <option value="">Any owner</option>
            <option value="none">No owner (open leads)</option>
            {[...new Set(teamOptions.map((m) => m.branch))].map((b) => (
              <optgroup key={b} label={b || "Team"}>
                {teamOptions.filter((m) => m.branch === b).map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
              </optgroup>
            ))}
            {otherOwners.length > 0 && (
              <optgroup label={teamOptions.length ? "Other names" : "Owners"}>
                {otherOwners.map((o) => <option key={o} value={o}>{o}</option>)}
              </optgroup>
            )}
          </select>
          <select name="followUp" defaultValue={f.followUp ?? ""} className={cn(sel, FOLD)} aria-label="Next follow-up">
            <option value="">Any follow-up date</option>
            {FOLLOW_UP_FILTERS.map((v) => <option key={v} value={v}>{FOLLOW_UP_FILTER_LABELS[v]}</option>)}
          </select>
          <select name="type" defaultValue={f.type ?? ""} className={cn(sel, FOLD)} aria-label="Enquiry type">
            <option value="">All {name} enquiries</option>
            {SEGMENT_TYPES[segment].map((t) => <option key={t} value={t}>{LEAD_TYPE_LABELS[t]}</option>)}
          </select>
          <select name="location" defaultValue={f.location ?? ""} className={cn(sel, FOLD)} aria-label="Location">
            <option value="">All locations</option>
            {locations.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
          </select>
          <div className={cn("grid grid-cols-2 gap-2", FOLD_GRID)}>
            <label className="flex min-w-0 items-center gap-1.5 text-xs text-muted">From <input type="date" name="from" defaultValue={f.from} className={`${sel} flex-1 px-2`} /></label>
            <label className="flex min-w-0 items-center gap-1.5 text-xs text-muted">To <input type="date" name="to" defaultValue={f.to} className={`${sel} flex-1 px-2`} /></label>
          </div>
        </div>
        <details open={marketingFiltered} className={cn("group mt-2", FOLD)}>
          <summary className="cursor-pointer py-1 text-xs font-semibold text-muted select-none hover:text-ink">
            Marketing filters{marketingFiltered ? " (in use)" : ""}: channel, campaign, WhatsApp
          </summary>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <select name="channel" defaultValue={f.channel ?? ""} className={sel} aria-label="Channel">
              <option value="">All channels</option>
              {LEAD_CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_LABELS[c]}</option>)}
            </select>
            <select name="platform" defaultValue={f.platform ?? ""} className={sel} aria-label="Ad platform">
              <option value="">Any ad platform</option>
              {AD_PLATFORMS.map((p) => <option key={p} value={p}>{AD_PLATFORM_LABELS[p]}</option>)}
            </select>
            <select name="source" defaultValue={f.source ?? ""} className={sel} aria-label="UTM source">
              <option value="">All UTM sources</option>
              <option value="direct">No UTM source</option>
              {sources.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select name="wa" defaultValue={f.wa ?? ""} className={sel} aria-label="WhatsApp confirmation">
              <option value="">Any WhatsApp status</option>
              {NOTIFICATION_STATUSES.filter((s) => s !== "sending").map((s) => <option key={s} value={s}>WhatsApp: {NOTIFICATION_STATUS_LABELS[s]}</option>)}
              <option value="none">WhatsApp: none queued</option>
            </select>
            <select name="campaign" defaultValue={f.campaign ?? ""} className={`${sel} sm:col-span-2 lg:col-span-4`} aria-label="Campaign">
              <option value="">All campaigns</option>
              {campaigns.map((c) => <option key={c} value={c}>{campaignLabel(c)}</option>)}
            </select>
          </div>
        </details>
        <div className="mt-3 flex gap-2">
          <button className="h-10 rounded-lg bg-ink px-5 text-sm font-semibold text-white">Apply filters</button>
          <Link href={base} className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-muted hover:text-ink">Reset</Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <Empty>No {name} leads found.</Empty>
      ) : (
        <>
          {!teamOptions.length && (
            <p className="mb-3 rounded-xl bg-[#fff4e0] px-4 py-3 text-sm text-[#9a5b00]">
              Add your {name} team in <Link href="/admin/settings#lead-owners" className="font-semibold underline">Settings → Lead owners</Link> to give leads an owner.
            </p>
          )}
          <LeadBoard
            rows={rows.map((l) => toLeadRow(l, whatsapp.get(l.id) ?? null))}
            segment={segment}
            team={teamOptions}
            otherOwners={otherOwners}
            today={today}
          />
        </>
      )}

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted">Page {f.page} of {pages}</span>
          <div className="flex gap-2">
            {(f.page ?? 1) > 1 && <Link href={pageHref((f.page ?? 1) - 1)} className="rounded-lg border border-line bg-white px-4 py-2 font-semibold">Previous</Link>}
            {(f.page ?? 1) < pages && <Link href={pageHref((f.page ?? 1) + 1)} className="rounded-lg border border-line bg-white px-4 py-2 font-semibold">Next</Link>}
          </div>
        </nav>
      )}
    </>
  );
}

const DOT: Record<string, string> = {
  neutral: "bg-ink/30",
  blue: "bg-vw-blue",
  green: "bg-success",
  amber: "bg-[#d98a00]",
  red: "bg-danger",
  teal: "bg-[#00a99d]",
};
