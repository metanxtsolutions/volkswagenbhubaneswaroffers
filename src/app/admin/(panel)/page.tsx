import { CheckCircle2, CircleAlert } from "lucide-react";
import Link from "next/link";
import { count, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { IVR_LINES, locations, vehicles } from "@/db/schema";
import { CallStatusBadge } from "@/components/admin/call-status";
import { LeadStatusBadge } from "@/components/admin/lead-status";
import { AdminHeader, Card } from "@/components/admin/ui";
import { dashboardStats, whatsappStats } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/dal";
import { getActiveTracking, getIvrSettings, getSiteSettings, getWhatsAppSettings } from "@/lib/data/public";
import { ivrConfigured, IVR_LINE_LABELS } from "@/lib/ivr/omni";
import { callDashboard } from "@/lib/ivr/queries";
import { displayMobile } from "@/lib/whatsapp/templates";
import { LEAD_TYPE_LABELS, formatDateTime } from "@/lib/format";
import { CHANNEL_LABELS, type LeadChannel } from "@/lib/leads/channel";
import { LEAD_SEGMENTS, SEGMENT_LABELS, SEGMENT_PATHS, type LeadSegment } from "@/lib/leads/segment";
import { statusLabel } from "@/lib/leads/status";
import { cn } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const user = await requireAdmin();
  const [stats, calls, ivr, site, tracking, wa, waStats, [locStats], [vehStats], sp] = await Promise.all([
    dashboardStats(),
    callDashboard(),
    getIvrSettings(),
    getSiteSettings(),
    getActiveTracking(),
    getWhatsAppSettings(),
    whatsappStats(),
    db.select({ unverified: sql<number>`count(*) filter (where ${locations.isVerified} = false)::int`, noPhone: sql<number>`count(*) filter (where ${locations.phone} = '')::int` }).from(locations),
    db.select({ noImage: count() }).from(vehicles).where(isNull(vehicles.cardImage)),
    searchParams,
  ]);

  const checklist = [
    { done: Boolean(site.salesPhone), label: "Sales phone number", href: "/admin/settings" },
    { done: Boolean(site.whatsappNumber), label: "WhatsApp number", href: "/admin/settings" },
    { done: Boolean(site.salesEmail), label: "Sales email address", href: "/admin/settings" },
    { done: locStats.unverified === 0, label: `Verify location addresses (${locStats.unverified} unverified)`, href: "/admin/locations" },
    { done: locStats.noPhone === 0, label: `Location phone numbers & hours (${locStats.noPhone} missing phone)`, href: "/admin/locations" },
    { done: Boolean(process.env.RESEND_API_KEY || process.env.LEAD_WEBHOOK_URL), label: "Lead notifications (RESEND_API_KEY or LEAD_WEBHOOK_URL)", href: "/admin/settings" },
    { done: site.notifyEmails.length > 0 || Boolean(process.env.LEAD_NOTIFY_EMAILS), label: "Lead notification recipients", href: "/admin/settings" },
    {
      done: wa.enabled && Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
      label: "WhatsApp alerts (API connected and switched on)",
      href: "/admin/settings",
    },
    { done: Boolean(tracking.gtmId || tracking.ga4Id), label: "Google Analytics 4 / Tag Manager", href: "/admin/settings" },
    { done: Boolean(tracking.metaPixelId), label: "Meta Pixel", href: "/admin/settings" },
    { done: Boolean(tracking.metaPixelId && process.env.META_CAPI_ACCESS_TOKEN), label: "Meta Conversions API (META_CAPI_ACCESS_TOKEN)", href: "/admin/settings" },
    {
      done: Boolean(process.env.META_LEADS_ACCESS_TOKEN && process.env.META_LEADS_PAGE_ID && process.env.META_APP_SECRET),
      label: "Meta lead ads into Leads (META_LEADS_ACCESS_TOKEN)",
      href: "/admin/settings",
    },
    { done: Boolean(tracking.googleAdsId), label: "Google Ads conversion tracking", href: "/admin/settings" },
    { done: IVR_LINES.every(ivrConfigured), label: "IVR calls (IVR_SALES_API_KEY and IVR_SERVICE_API_KEY)", href: "/admin/settings#ivr" },
    { done: wa.missedCallAlerts, label: "Missed-call WhatsApp alerts (once Meta approves osl_team_missed_call_v1)", href: "/admin/settings" },
    {
      done: IVR_LINES.every((l) => Boolean(ivr[l].clickToCallCallerId)),
      label: "Click-to-call caller IDs (once Omnisutra enables ClickToCall)",
      href: "/admin/settings#ivr",
    },
    { done: vehStats.noImage === 0, label: `Official vehicle photography (${vehStats.noImage} models use illustrations)`, href: "/admin/vehicles" },
  ];
  const pending = checklist.filter((c) => !c.done).length;

  return (
    <>
      <AdminHeader title={`Welcome, ${user.name.split(" ")[0]}`} subtitle="Leads, calls and website health at a glance." />
      {sp.denied && <p className="mb-6 rounded-xl bg-[#fff4e0] px-4 py-3 text-sm font-medium text-[#9a5b00]">That area is limited to administrators.</p>}

      <div className="grid gap-6 xl:grid-cols-2">
        {LEAD_SEGMENTS.map((s) => (
          <TeamPanel key={s} segment={s} counts={stats.bySegment[s]} today={istDate(stats.startToday)} week={istDate(stats.week)} />
        ))}
      </div>

      {(IVR_LINES.some(ivrConfigured) || calls.totals.month > 0) && <CallsCard calls={calls} />}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card title="Enquiry types" description="Last 30 days">
          <BarList rows={stats.byType.map((r) => ({ label: LEAD_TYPE_LABELS[r.key] ?? r.key, n: r.n }))} />
        </Card>
        <Card title="Lead channels" description={<>Last 30 days · <Link href="/admin/growth" className="font-semibold text-tata hover:underline">Growth report →</Link></>}>
          <BarList rows={stats.byChannel.map((r) => ({ label: CHANNEL_LABELS[r.key as LeadChannel] ?? r.key, n: r.n }))} />
        </Card>
        <Card title={`Setup checklist${pending ? ` · ${pending} to do` : ""}`}>
          <ul className="space-y-2.5 text-sm">
            {checklist.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className="flex items-start gap-2 hover:underline">
                  {c.done ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-[#c27400]" />}
                  <span className={c.done ? "text-muted line-through" : ""}>{c.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {(wa.enabled || waStats.total > 0) && (
        <Card title="WhatsApp messages" description="Last 7 days, customer confirmations and team alerts" className="mt-6">
          <div className="grid gap-4 sm:grid-cols-5">
            {[
              { label: "Sent", value: waStats.sent, href: "/admin/leads?wa=sent" },
              { label: "Delivered", value: waStats.delivered, href: "/admin/leads?wa=delivered" },
              { label: "Read", value: waStats.read, href: "/admin/leads?wa=read" },
              { label: "Waiting or retrying", value: waStats.waiting, href: "/admin/leads?wa=retry" },
              { label: "Failed", value: waStats.failed, href: "/admin/leads?wa=failed" },
            ].map((k) => (
              <Link key={k.label} href={k.href} className="rounded-xl bg-mist/50 p-4 hover:bg-mist">
                <p className="text-xs font-semibold text-muted">{k.label}</p>
                <p className={`mt-1 font-display text-2xl font-extrabold ${k.label === "Failed" && k.value > 0 ? "text-danger" : ""}`}>{k.value}</p>
              </Link>
            ))}
          </div>
        </Card>
      )}

      <Card title="Latest leads" className="mt-6">
        {stats.recent.length === 0 ? (
          <p className="text-sm text-muted">No leads yet. They appear here as soon as a visitor submits a form.</p>
        ) : (
          <ul className="divide-y divide-line">
            {stats.recent.map((l) => (
              <li key={l.id}>
                <Link href={`/admin/leads/${l.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm hover:bg-mist/50">
                  <span className="w-28 font-mono text-xs text-muted">{l.leadCode}</span>
                  <span className="min-w-40 flex-1 font-semibold">{l.name}</span>
                  <span className="text-muted">{LEAD_TYPE_LABELS[l.enquiryType]}</span>
                  <span className="text-muted">{l.vehicleName ?? ""}</span>
                  <span className="text-xs text-muted">{formatDateTime(l.createdAt)}</span>
                  <LeadStatusBadge status={l.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

type TeamCounts = Awaited<ReturnType<typeof dashboardStats>>["bySegment"][LeadSegment];

/**
 * One team's leads at a glance: Sales (showroom callers) and After-sales (workshop callers) each get their own panel, with
 * the queues they work from first, then what came in, then how far leads got. Every tile opens the matching filtered list.
 */
function TeamPanel({ segment, counts: c, today, week }: { segment: LeadSegment; counts: TeamCounts; today: string; week: string }) {
  const href = (q: Record<string, string>) => `${SEGMENT_PATHS[segment]}${Object.keys(q).length ? `?${new URLSearchParams(q)}` : ""}`;
  const sales = segment === "sales";
  const tiles: { label: string; value: number; q: Record<string, string>; tone?: "alert" | "warn" }[] = [
    { label: "New (uncontacted)", value: c.open, q: { status: "new" }, tone: c.open ? "warn" : undefined },
    { label: "Follow-ups due", value: c.due, q: { followUp: "due" }, tone: c.due ? "alert" : undefined },
    { label: "No owner", value: c.noOwner, q: { owner: "none" } },
    { label: "Today", value: c.today, q: { from: today } },
    { label: "Last 7 days", value: c.week, q: { from: week } },
    sales
      ? { label: statusLabel("test_drive_scheduled", segment), value: c.testDrive, q: { status: "test_drive_scheduled" } }
      : { label: "Complaints", value: c.complaint, q: { status: "complaint" }, tone: c.complaint ? "alert" : undefined },
    { label: statusLabel("booked", segment), value: c.booked, q: { status: "booked" } },
    { label: statusLabel("converted", segment), value: c.converted, q: { status: "converted" } },
  ];
  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-bold">
          {SEGMENT_LABELS[segment]} <span className="ml-1 text-sm font-semibold text-muted">{c.total} leads</span>
        </h2>
        <Link href={SEGMENT_PATHS[segment]} className="text-sm font-semibold text-tata hover:underline">
          Open {sales ? "sales" : "after-sales"} leads →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((k) => (
          <Link key={k.label} href={href(k.q)} className="rounded-xl bg-mist/50 p-4 hover:bg-mist">
            <p className="text-xs font-semibold text-muted">{k.label}</p>
            <p className={cn("mt-1 font-display text-2xl font-extrabold", k.tone === "alert" && "text-danger", k.tone === "warn" && "text-[#c27400]")}>{k.value}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** The IST calendar date of a moment, as the leads list's From / To filters take it. */
const istDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);

/** Inbound IVR calls: today, the last 7 and 30 days, the options callers chose, and the latest calls nobody answered. */
function CallsCard({ calls }: { calls: Awaited<ReturnType<typeof callDashboard>> }) {
  const { totals: t, byOption, missed, since } = calls;
  const answeredPct = t.month ? Math.round((t.monthAnswered / t.month) * 100) : 0;
  const tiles = [
    { label: "Calls today", value: t.today, sub: `${t.todayAnswered} answered`, href: `/admin/calls?from=${istDate(since.today)}` },
    { label: "Missed today", value: t.todayMissed, href: `/admin/calls?status=missed&from=${istDate(since.today)}`, alert: t.todayMissed > 0 },
    { label: "Last 7 days", value: t.week, sub: `${t.weekMissed} not answered`, href: `/admin/calls?from=${istDate(since.week)}` },
    {
      label: "Last 30 days",
      value: t.month,
      sub: `Sales ${t.monthSales} · Service ${t.monthService} · ${answeredPct}% answered`,
      href: `/admin/calls?from=${istDate(since.month)}`,
    },
  ];
  return (
    <Card
      title="Phone calls"
      description={<>Inbound calls to the sales and service IVRs · <Link href="/admin/calls" className="font-semibold text-tata hover:underline">All calls →</Link></>}
      className="mt-6"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((k) => (
          <Link key={k.label} href={k.href} className="rounded-xl bg-mist/50 p-4 hover:bg-mist">
            <p className="text-xs font-semibold text-muted">{k.label}</p>
            <p className={`mt-1 font-display text-2xl font-extrabold ${k.alert ? "text-danger" : ""}`}>{k.value}</p>
            {k.sub && <p className="mt-1 text-xs text-muted">{k.sub}</p>}
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <h3 className="mb-3 text-sm font-semibold">Option chosen · last 30 days, {t.monthCallers} caller{t.monthCallers === 1 ? "" : "s"}</h3>
          <BarList rows={byOption.map((r) => ({ label: `${IVR_LINE_LABELS[r.line]} · ${r.location ?? "No option chosen"}`, n: r.n }))} />
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold">Latest calls not answered · last 7 days</h3>
          {missed.length === 0 ? (
            <p className="text-sm text-muted">None. Every call in the last 7 days was answered.</p>
          ) : (
            <ul className="divide-y divide-line">
              {missed.map(({ call: c, leadCode }) => (
                <li key={c.id}>
                  <Link
                    href={c.leadId ? `/admin/leads/${c.leadId}` : `/admin/calls?q=${c.callerPhone}`}
                    className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-mist/50"
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold">{displayMobile(c.callerPhone)}</span>
                      <span className="block truncate text-xs text-muted">
                        {formatDateTime(c.startedAt)} · {IVR_LINE_LABELS[c.line]}
                        {c.locationName ? ` · ${c.locationName}` : !c.menuKey && !c.agentPhone ? " · hung up in the menu" : ""}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {leadCode && <span className="font-mono text-xs text-tata">{leadCode}</span>}
                      <CallStatusBadge status={c.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}

function BarList({ rows }: { rows: { label: string; n: number }[] }) {
  if (!rows.length) return <p className="text-sm text-muted">No data yet.</p>;
  const max = Math.max(...rows.map((r) => r.n));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <div className="flex justify-between"><span>{r.label}</span><span className="font-semibold">{r.n}</span></div>
          <div className="mt-1 h-1.5 rounded-full bg-mist"><div className="h-full rounded-full bg-tata" style={{ width: `${(r.n / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
