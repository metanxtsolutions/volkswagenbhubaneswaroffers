import { Download } from "lucide-react";
import Link from "next/link";
import { after } from "next/server";
import { CallStatusBadge, CALL_STATUS_LABELS } from "@/components/admin/call-status";
import { IvrSyncButton } from "@/components/admin/ivr-tools";
import { LeadStatusBadge } from "@/components/admin/lead-status";
import { AdminHeader, Empty, Table } from "@/components/admin/ui";
import { CALL_STATUSES, IVR_LINES } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/dal";
import { getLocations } from "@/lib/data/public";
import { formatDateTime } from "@/lib/format";
import { ivrConfigured, IVR_LINE_LABELS } from "@/lib/ivr/omni";
import { formatSeconds } from "@/lib/ivr/parse";
import { callCounts, callStats, CALLS_PAGE_SIZE, listCalls, parseCallFilters } from "@/lib/ivr/queries";
import { autoSyncIvr, syncStatus } from "@/lib/ivr/sync";
import { cn, todayIST } from "@/lib/utils";
import { displayMobile } from "@/lib/whatsapp/templates";

export const metadata = { title: "Calls" };

/** Admin → Calls: every call to the sales and service IVRs, and click-to-calls placed from leads. */
export default async function CallsPage({ searchParams }: PageProps<"/admin/calls">) {
  const user = await requireAdmin();
  const f = parseCallFilters(await searchParams);
  const [{ rows, total }, counts, stats, locations, sync] = await Promise.all([listCalls(f), callCounts(f), callStats(), getLocations(), syncStatus()]);
  // Keeps the list current without a frequent cron: fetches the report after the page is sent, at most every few minutes.
  after(autoSyncIvr);

  const connected = IVR_LINES.filter(ivrConfigured);
  const qs = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== "page" && k !== "line").map(([k, v]) => [k, String(v)]));
  const withLine = (line?: string, page?: number) => {
    const p = new URLSearchParams(qs);
    if (line) p.set("line", line);
    if (page && page > 1) p.set("page", String(page));
    return `/admin/calls${p.size ? `?${p}` : ""}`;
  };
  const exportHref = (format: "xlsx" | "csv") => {
    const p = new URLSearchParams(qs);
    if (f.line) p.set("line", f.line);
    p.set("format", format);
    return `/api/admin/calls/export?${p}`;
  };
  const pages = Math.max(1, Math.ceil(total / CALLS_PAGE_SIZE));
  const lastSync = sync.filter((s) => s.lastOkAt).sort((a, b) => b.lastOkAt!.getTime() - a.lastOkAt!.getTime())[0];
  const syncErrors = sync.filter((s) => s.lastError);
  const sel = "h-10 w-full min-w-0 rounded-lg border border-line bg-white px-3 text-sm";
  const tabs = [{ key: undefined, label: "All", n: counts.all }, ...IVR_LINES.map((l) => ({ key: l, label: IVR_LINE_LABELS[l], n: counts[l] }))];

  return (
    <>
      <AdminHeader
        title="Calls"
        subtitle={
          connected.length
            ? `Calls to the ${connected.map((l) => IVR_LINE_LABELS[l].toLowerCase()).join(" and ")} IVR${connected.length > 1 ? "s" : ""}${lastSync?.lastOkAt ? ` · last synced ${formatDateTime(lastSync.lastOkAt)}` : ""}`
            : "No IVR connected yet"
        }
        actions={
          <div className="flex flex-wrap items-start justify-end gap-2">
            {/* The export follows the filters and line tab on screen, and includes every page. */}
            <a href={exportHref("xlsx")} className="inline-flex h-10 items-center gap-2 rounded-lg bg-vw-blue px-4 text-sm font-semibold text-white"><Download className="size-4" /> Excel</a>
            <a href={exportHref("csv")} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold"><Download className="size-4" /> CSV</a>
            {connected.length > 0 && <IvrSyncButton />}
          </div>
        }
      />

      {!connected.length && (
        <p className="mb-6 rounded-xl bg-[#fff4e0] px-4 py-3 text-sm text-[#9a5b00]">
          No IVR is set up yet. To see calls here, add IVR_API_URL, IVR_SALES_API_KEY and IVR_SERVICE_API_KEY from your IVR provider in Vercel, then use Check connection under{" "}
          {user.role === "admin" ? <Link href="/admin/settings#ivr" className="font-semibold underline">Settings → IVR calls</Link> : "Settings → IVR calls"}.
        </p>
      )}
      {syncErrors.length > 0 && (
        <p className="mb-6 rounded-xl bg-[#fdeceb] px-4 py-3 text-sm text-danger">
          {syncErrors.map((s) => `${IVR_LINE_LABELS[s.line]} IVR sync failed ${formatDateTime(s.lastRunAt)}: ${s.lastError}`).join(" · ")}
        </p>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Calls today", value: stats.today.total },
          { label: "Answered today", value: stats.today.answered },
          { label: "Missed today", value: stats.today.missed, href: `/admin/calls?status=missed&from=${todayIST()}`, alert: stats.today.missed > 0 },
          { label: "Missed, last 7 days", value: stats.week.missed, sub: `of ${stats.week.total}` },
        ].map((s) => {
          const body = (
            <>
              <p className="text-xs font-semibold text-muted">{s.label}</p>
              <p className={cn("mt-1 font-display text-2xl font-extrabold", s.alert && "text-danger")}>
                {s.value}
                {s.sub && <span className="ml-1 text-sm font-semibold text-muted">{s.sub}</span>}
              </p>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="rounded-2xl border border-line bg-white p-4 hover:border-ink/30">{body}</Link>
          ) : (
            <div key={s.label} className="rounded-2xl border border-line bg-white p-4">{body}</div>
          );
        })}
      </div>

      <nav aria-label="IVR lines" className="mb-6 flex gap-1 border-b border-line">
        {tabs.map((t) => (
          <Link
            key={t.label}
            href={withLine(t.key)}
            aria-current={t.key === f.line ? "page" : undefined}
            className={cn("-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold", t.key === f.line ? "border-vw-blue text-ink" : "border-transparent text-muted hover:text-ink")}
          >
            {t.label}
            <span className={cn("rounded-full px-2 py-0.5 text-xs", t.key === f.line ? "bg-vw-blue text-white" : "bg-mist text-muted")}>{t.n}</span>
          </Link>
        ))}
      </nav>

      <form className="mb-6 grid grid-cols-1 gap-2 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        {f.line && <input type="hidden" name="line" value={f.line} />}
        <input name="q" defaultValue={f.q} placeholder="Search caller number, name or Lead ID" className={`${sel} lg:col-span-2`} />
        <select name="status" defaultValue={f.status ?? ""} className={sel} aria-label="Call status">
          <option value="">All calls</option>
          {CALL_STATUSES.map((s) => <option key={s} value={s}>{CALL_STATUS_LABELS[s]}</option>)}
        </select>
        <select name="location" defaultValue={f.location ?? ""} className={sel} aria-label="Option chosen">
          <option value="">Any option chosen</option>
          {locations.map((l) => <option key={l.slug} value={l.slug}>{l.name}</option>)}
        </select>
        <label className="flex min-w-0 items-center gap-2 text-xs text-muted">From <input type="date" name="from" defaultValue={f.from} className={`${sel} flex-1`} /></label>
        <label className="flex min-w-0 items-center gap-2 text-xs text-muted">To <input type="date" name="to" defaultValue={f.to} className={`${sel} flex-1`} /></label>
        <div className="flex gap-2 lg:col-span-2">
          <button className="h-10 rounded-lg bg-ink px-5 text-sm font-semibold text-white">Apply filters</button>
          <Link href={withLine(f.line)} className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-muted hover:text-ink">Reset</Link>
        </div>
      </form>

      {rows.length === 0 ? (
        <Empty>{connected.length ? "No calls match these filters yet." : "No calls yet."}</Empty>
      ) : (
        <Table head={["Time", "Caller", "Line", "Option chosen", "Team phone", "Talk time", "Status", "Lead", "Recording"]}>
          {rows.map(({ call: c, leadCode, leadName, leadStatus }) => (
            <tr key={c.id} className="hover:bg-mist/40">
              <td className="px-4 py-3 text-xs whitespace-nowrap text-muted">{formatDateTime(c.startedAt)}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                <a href={`tel:+91${c.callerPhone}`} className="font-semibold hover:underline">{displayMobile(c.callerPhone)}</a>
                {c.direction === "outbound" && <span className="block text-xs text-muted">Called by {c.placedBy ?? "the team"}</span>}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{IVR_LINE_LABELS[c.line]}</td>
              <td className="px-4 py-3">{c.menuKey ? <><span className="font-mono text-xs text-muted">{c.menuKey}</span> {c.locationName ?? ""}</> : <span className="text-muted">–</span>}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                {!c.agentPhone ? (
                  <span className="text-muted">–</span>
                ) : c.status === "answered" || c.direction === "outbound" ? (
                  displayMobile(c.agentPhone)
                ) : (
                  <span className="text-muted">Rang {displayMobile(c.agentPhone)}</span>
                )}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">{c.talkSec ? formatSeconds(c.talkSec) : <span className="text-muted">–</span>}</td>
              <td className="px-4 py-3">
                <CallStatusBadge status={c.status} />
                {c.direction === "inbound" && c.status === "missed" && !c.menuKey && !c.agentPhone && <span className="mt-1 block text-xs text-muted">Hung up in the menu</span>}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {c.leadId && leadCode ? (
                  <Link href={`/admin/leads/${c.leadId}`} className="font-mono text-xs font-semibold text-vw-blue hover:underline">{leadCode}</Link>
                ) : (
                  <span className="text-muted">–</span>
                )}
                {leadName && leadName !== "IVR caller" && <span className="block text-xs text-muted">{leadName}</span>}
                {leadStatus && <span className="mt-1 block"><LeadStatusBadge status={leadStatus} /></span>}
              </td>
              <td className="px-4 py-3">{c.recordingUrl ? <audio controls preload="none" src={c.recordingUrl} className="h-8 w-48" /> : <span className="text-muted">–</span>}</td>
            </tr>
          ))}
        </Table>
      )}

      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted">Page {f.page} of {pages}</span>
          <div className="flex gap-2">
            {f.page > 1 && <Link href={withLine(f.line, f.page - 1)} className="rounded-lg border border-line bg-white px-4 py-2 font-semibold">Previous</Link>}
            {f.page < pages && <Link href={withLine(f.line, f.page + 1)} className="rounded-lg border border-line bg-white px-4 py-2 font-semibold">Next</Link>}
          </div>
        </nav>
      )}
    </>
  );
}
