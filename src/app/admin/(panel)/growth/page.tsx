import Link from "next/link";
import { AdminHeader, Card, Empty, Table } from "@/components/admin/ui";
import { summariseLeads, type Funnel } from "@/lib/admin/growth";
import { growthRows } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/dal";
import { getLocations } from "@/lib/data/public";
import { businessProfileUrl, CHANNEL_LABELS, ORGANIC_CHANNELS } from "@/lib/leads/channel";
import { cn, siteUrl } from "@/lib/utils";

export const metadata = { title: "Growth" };

const PERIODS = [30, 90, 365];

const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "–");
const td = "px-4 py-3 tabular-nums";

export default async function GrowthPage({ searchParams }: PageProps<"/admin/growth">) {
  await requireAdmin();
  const sp = await searchParams;
  const days = PERIODS.find((p) => String(p) === sp.days) ?? 90;
  const [rows, locations] = await Promise.all([growthRows(days), getLocations()]);
  const s = summariseLeads(rows);
  const t = s.total;

  return (
    <>
      <AdminHeader
        title="Growth"
        subtitle="Which channels and pages bring enquiries, test drives and bookings. Outcomes follow each lead's status, so keep statuses up to date in Leads."
        actions={PERIODS.map((p) => (
          <Link
            key={p}
            href={`/admin/growth?days=${p}`}
            className={cn("rounded-lg border px-4 py-2 text-sm font-semibold", p === days ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40")}
          >
            {p === 365 ? "12 months" : `${p} days`}
          </Link>
        ))}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Leads", value: t.leads, note: `${t.sales} sales · ${t.service} after-sales` },
          { label: "From search, Business Profile & AI", value: t.organic, note: `${pct(t.organic, t.leads)} of leads` },
          { label: "First found us through search", value: s.organicFirstTouch, note: "Includes leads that came back another way" },
          { label: "Test drive or later", value: t.testDrivesScheduled, note: `${t.testDriveRequests} test drive requests` },
          { label: "Booked / converted", value: t.booked, note: `${pct(t.booked, t.leads)} of leads · ${t.converted} converted` },
        ].map((k) => (
          <div key={k.label} className="rounded-2xl border border-line bg-white p-5">
            <p className="text-xs font-semibold text-muted">{k.label}</p>
            <p className="mt-2 font-display text-3xl font-extrabold">{k.value}</p>
            <p className="mt-1 text-xs text-muted">{k.note}</p>
          </div>
        ))}
      </div>

      {t.leads === 0 ? (
        <Empty>No leads in this period yet.</Empty>
      ) : (
        <>
          <h2 className="mt-10 mb-3 font-display text-lg font-bold">By channel</h2>
          <Table head={["Channel", "Leads", "Sales", "After-sales", "Test drive requests", "Test drive or later", "Booked", "Delivered / serviced", "Not interested / lost"]}>
            {s.byChannel.map((c) => (
              <tr key={c.channel} className={cn(ORGANIC_CHANNELS.includes(c.channel) && "bg-vw-blue/5")}>
                <td className="px-4 py-3 font-semibold">
                  <Link href={`/admin/leads?channel=${c.channel}&from=${since(days)}`} className="text-vw-blue hover:underline">{CHANNEL_LABELS[c.channel]}</Link>
                </td>
                <td className={td}>{c.leads}</td>
                <td className={td}>{c.sales}</td>
                <td className={td}>{c.service}</td>
                <td className={td}>{c.testDriveRequests}</td>
                <td className={td}>{c.testDrivesScheduled}</td>
                <td className={td}>{c.booked}</td>
                <td className={td}>{c.converted}</td>
                <td className={td}>{c.lost}</td>
              </tr>
            ))}
          </Table>
          <p className="mt-2 text-xs text-muted">Shaded rows are organic channels: Google and Bing results, Business Profile links and AI assistants such as ChatGPT, Gemini and Perplexity.</p>

          <h2 className="mt-10 mb-3 font-display text-lg font-bold">Landing pages</h2>
          <p className="mb-3 text-sm text-muted">The page each lead first arrived on in their latest visit. Pages with many organic leads are the ones to keep improving.</p>
          <BreakdownTable label="Page" rows={s.byLandingPage} link />

          <div className="mt-10 grid gap-10 xl:grid-cols-2">
            <div>
              <h2 className="mb-3 font-display text-lg font-bold">By location</h2>
              <BreakdownTable label="Location" rows={s.byLocation} />
            </div>
            <div>
              <h2 className="mb-3 font-display text-lg font-bold">By model</h2>
              <BreakdownTable label="Model" rows={s.byModel} />
            </div>
          </div>
        </>
      )}

      <Card
        title="Business Profile links"
        description="Use each link as the website in that centre's Google Business Profile. Visits from the profile then count as Google Business Profile here instead of organic search or direct."
        className="mt-10"
      >
        <ul className="divide-y divide-line text-sm">
          {locations.map((l) => (
            <li key={l.slug} className="grid gap-1 py-3 md:grid-cols-[14rem_1fr] md:items-center">
              <span className="font-semibold">{l.name}</span>
              <code className="overflow-x-auto rounded bg-mist px-2 py-1 text-xs whitespace-nowrap">{businessProfileUrl(siteUrl(`/locations/${l.slug}`), l.slug)}</code>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="How channels are worked out" className="mt-6">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>Each lead keeps the channel of the visit that brought them, unless they later return by a paid ad, a tagged link or another website.</li>
          <li><strong className="text-ink">Paid search</strong>: a Google Ads click (gclid) or a paid UTM medium such as cpc. <strong className="text-ink">Paid social</strong>: a paid medium from Facebook or Instagram. Tag ads with utm_medium=paid so they are not counted as social.</li>
          <li><strong className="text-ink">Google Business Profile</strong>: links tagged utm_source=gbp (above). <strong className="text-ink">Organic search</strong>: arrivals from Google, Bing and other search engines without ad tags.</li>
          <li><strong className="text-ink">AI assistants</strong>: arrivals from ChatGPT, Gemini, Perplexity, Copilot and similar, including ChatGPT&apos;s utm_source=chatgpt.com tag.</li>
          <li>Phone calls and walk-ins are not website leads; log them in Leads only if they were entered there.</li>
        </ul>
      </Card>
    </>
  );
}

function since(days: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() - days * 864e5));
}

function BreakdownTable({ label, rows, link = false }: { label: string; rows: (Funnel & { label: string })[]; link?: boolean }) {
  if (!rows.length) return <Empty>No data yet.</Empty>;
  return (
    <Table head={[label, "Leads", "Organic", "Test drive or later", "Booked"]}>
      {rows.map((r) => (
        <tr key={r.label}>
          <td className="px-4 py-3 font-medium">
            {link && r.label.startsWith("/") ? (
              <a href={r.label} target="_blank" rel="noopener noreferrer" className="hover:underline">{r.label}</a>
            ) : (
              r.label
            )}
          </td>
          <td className={td}>{r.leads}</td>
          <td className={td}>{r.organic} <span className="text-xs text-muted">({pct(r.organic, r.leads)})</span></td>
          <td className={td}>{r.testDrivesScheduled}</td>
          <td className={td}>{r.booked}</td>
        </tr>
      ))}
    </Table>
  );
}
