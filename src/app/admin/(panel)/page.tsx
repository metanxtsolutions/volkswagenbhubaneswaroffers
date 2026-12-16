import { CheckCircle2, CircleAlert } from "lucide-react";
import Link from "next/link";
import { asc, count, sql } from "drizzle-orm";
import { db } from "@/db";
import { IVR_LINES, locations, offers, testimonials, vehicles } from "@/db/schema";
import { BRAND } from "@/lib/brand";
import { CallStatusBadge } from "@/components/admin/call-status";
import { LeadStatusBadge } from "@/components/admin/lead-status";
import { AdminHeader, Card } from "@/components/admin/ui";
import { dashboardStats, whatsappStats } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/dal";
import { getActiveTracking, getSiteSettings, getWhatsAppSettings } from "@/lib/data/public";
import { ivrConfigured, IVR_LINE_LABELS } from "@/lib/ivr/omni";
import { callDashboard } from "@/lib/ivr/queries";
import { displayMobile } from "@/lib/whatsapp/templates";
import { LEAD_TYPE_LABELS, formatDate, formatDateTime } from "@/lib/format";
import { CHANNEL_LABELS, type LeadChannel } from "@/lib/leads/channel";
import { LEAD_SEGMENTS, SEGMENT_LABELS, SEGMENT_PATHS, type LeadSegment } from "@/lib/leads/segment";
import { statusLabel } from "@/lib/leads/status";
import { cn } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

/** A vehicle price checked against volkswagen.co.in longer ago than this needs checking again. */
const PRICE_FRESH_DAYS = 30;

/** True when a price was checked against volkswagen.co.in within the last PRICE_FRESH_DAYS days (dates are IST). */
function priceCheckedRecently(d: string | null): boolean {
  return Boolean(d) && Date.now() - new Date(`${d}T00:00:00+05:30`).getTime() < PRICE_FRESH_DAYS * 864e5;
}

type ChecklistItem = { done: boolean; label: string; href: string; note?: string; sub?: { text: string; done: boolean }[] };

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  const user = await requireAdmin();
  const [stats, calls, site, tracking, wa, waStats, centres, models, [offerStats], [reviewStats], sp] = await Promise.all([
    dashboardStats(),
    callDashboard(),
    getSiteSettings(),
    getActiveTracking(),
    getWhatsAppSettings(),
    whatsappStats(),
    db.select({ name: locations.name, latitude: locations.latitude, longitude: locations.longitude, reviewUrl: locations.reviewUrl }).from(locations).orderBy(asc(locations.name)),
    db.select({ name: vehicles.name, priceVerifiedAt: vehicles.priceVerifiedAt }).from(vehicles).orderBy(asc(vehicles.name)),
    db.select({ unverified: sql<number>`count(*) filter (where ${offers.isVerified} = false)::int`, total: count() }).from(offers),
    db.select({ published: sql<number>`count(*) filter (where ${testimonials.isPublished} and ${testimonials.hasConsent})::int` }).from(testimonials),
    searchParams,
  ]);

  // What Volkswagen Bhubaneswar still has to supply or confirm before launch. Each item links to where it is set.
  const fresh = priceCheckedRecently;
  const emailFrom = process.env.LEAD_EMAIL_FROM ?? "";
  const checklist: ChecklistItem[] = [
    ...centres.map((c) => ({ done: Boolean(c.latitude && c.longitude), label: `Map pin: ${c.name}`, href: "/admin/locations" })),
    {
      done: BRAND.legalName !== BRAND.name,
      label: "Legal entity name of the dealership",
      href: "/admin/settings",
      note: "Supplied by the dealership; set as BRAND.legalName (src/lib/brand.ts).",
    },
    { done: Boolean(site.salesEmail), label: "Sales email address", href: "/admin/settings" },
    { done: Boolean(site.serviceEmail), label: "Service email address", href: "/admin/settings" },
    ...centres.map((c) => ({ done: Boolean(c.reviewUrl), label: `Google review link: ${c.name}`, href: "/admin/locations" })),
    {
      done: offerStats.total > 0 && offerStats.unverified === 0,
      label: offerStats.total ? `Offers to verify (${offerStats.unverified} of ${offerStats.total} not verified)` : "Offers: add running schemes with validity dates, then verify them",
      href: "/admin/offers",
    },
    {
      done: models.length > 0 && models.every((m) => fresh(m.priceVerifiedAt)),
      label: "Re-verify vehicle prices against volkswagen.co.in",
      href: "/admin/vehicles",
      sub: models.map((m) => ({ text: `${m.name}: ${m.priceVerifiedAt ? `checked ${formatDate(m.priceVerifiedAt)}` : "never checked"}`, done: fresh(m.priceVerifiedAt) })),
    },
    { done: reviewStats.published > 0, label: "Real customer reviews (with consent)", href: "/admin/testimonials" },
    { done: Boolean(tracking.gtmId), label: "Google Tag Manager ID", href: "/admin/settings" },
    { done: Boolean(tracking.ga4Id), label: "GA4 Measurement ID", href: "/admin/settings" },
    { done: Boolean(tracking.metaPixelId), label: "Meta Pixel ID", href: "/admin/settings" },
    { done: Boolean(tracking.googleAdsId), label: "Google Ads ID and conversion labels", href: "/admin/settings" },
    {
      done: Boolean(process.env.RESEND_API_KEY) && Boolean(emailFrom) && !/resend\.dev/i.test(emailFrom),
      label: "Resend sending domain for lead emails",
      href: "/admin/settings",
      note: "Verify the dealership's domain in Resend, then set RESEND_API_KEY and LEAD_EMAIL_FROM in Vercel.",
    },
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
        <Card title="Lead channels" description={<>Last 30 days · <Link href="/admin/growth" className="font-semibold text-vw-blue hover:underline">Growth report →</Link></>}>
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
                {!c.done && c.note && <p className="mt-0.5 ml-6 text-xs text-muted">{c.note}</p>}
                {c.sub && (
                  <ul className="mt-1 ml-6 space-y-0.5 text-xs">
                    {c.sub.map((x) => (
                      <li key={x.text} className={x.done ? "text-muted" : "text-[#9a5b00]"}>{x.text}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-line pt-3 text-xs text-muted">
            Later: WhatsApp alerts, IVR calls and Meta lead ads. They are not set up yet and leads save without them; Settings shows each one&apos;s status.
          </p>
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
        <Link href={SEGMENT_PATHS[segment]} className="text-sm font-semibold text-vw-blue hover:underline">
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
      description={<>Inbound calls to the sales and service IVRs · <Link href="/admin/calls" className="font-semibold text-vw-blue hover:underline">All calls →</Link></>}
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
                      {leadCode && <span className="font-mono text-xs text-vw-blue">{leadCode}</span>}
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
          <div className="mt-1 h-1.5 rounded-full bg-mist"><div className="h-full rounded-full bg-vw-blue" style={{ width: `${(r.n / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
