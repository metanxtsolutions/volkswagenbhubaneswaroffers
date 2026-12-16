import Link from "next/link";
import type { ReactNode } from "react";
import { AdminButton, AdminHeader, AdminLink, Badge, Card, Checkbox, Empty, Field, Select, Table } from "@/components/admin/ui";
import { campaignBreakdown, summariseCampaigns, type Breakdown, type CampaignSummary } from "@/lib/admin/campaigns";
import { campaignRows, googleConversionLeads } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/dal";
import { getActiveTracking } from "@/lib/data/public";
import { AD_PLATFORM_LABELS, AD_PLATFORMS, campaignLabel, type AdPlatform } from "@/lib/leads/campaign";
import { CONVERSION_OUTCOMES, GOOGLE_CONVERSION_PERIODS, googleConversionRows } from "@/lib/leads/conversions";
import { metaCapiConfigured } from "@/lib/leads/meta-capi";
import { cn } from "@/lib/utils";

export const metadata = { title: "Campaigns" };

const PERIODS = [7, 30, 90];

const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "–");
const td = "px-4 py-3 tabular-nums";

function since(days: number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() - days * 864e5));
}

const href = (params: Record<string, string | number | undefined>) =>
  `/admin/campaigns?${new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)]))}`;

const leadsHref = (days: number, platform: AdPlatform, campaign?: string) =>
  `/admin/leads?${new URLSearchParams({ platform, ...(campaign ? { campaign } : {}), from: since(days) })}`;

export default async function CampaignsPage({ searchParams }: PageProps<"/admin/campaigns">) {
  await requireAdmin();
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const days = PERIODS.find((p) => String(p) === one("days")) ?? 30;
  const platform = AD_PLATFORMS.find((p) => p === one("platform"));
  const campaign = one("campaign")?.slice(0, 200);
  const rows = await campaignRows(days);

  const periodLinks = PERIODS.map((p) => (
    <Link
      key={p}
      href={href({ days: p, platform, campaign })}
      className={cn("rounded-lg border px-4 py-2 text-sm font-semibold", p === days ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40")}
    >
      {p} days
    </Link>
  ));

  if (platform && campaign) return <CampaignDetail rows={rows} days={days} platform={platform} campaign={campaign} periodLinks={periodLinks} />;

  const s = summariseCampaigns(rows);
  const list = platform ? s.campaigns.filter((c) => c.platform === platform) : s.campaigns;

  return (
    <>
      <AdminHeader
        title="Campaigns"
        subtitle="Leads from Google Ads and Meta ads, and what happened to them. Outcomes follow each lead's status in Leads."
        actions={
          <>
            {periodLinks}
            <AdminLink href="/admin/campaigns/links" variant="secondary">Link builder</AdminLink>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Leads from ads" value={s.ads.leads} note={`${pct(s.ads.leads, s.total.leads)} of ${s.total.leads} website leads`} />
        {AD_PLATFORMS.map((p) => (
          <Tile
            key={p}
            label={AD_PLATFORM_LABELS[p]}
            value={s.platforms[p].leads}
            note={`${s.platforms[p].testDrivesScheduled} test drive or later · ${s.platforms[p].booked} booked`}
            href={href({ days, platform: p })}
          />
        ))}
        <Tile label="Helped by ads" value={s.assistedLeads} note="Clicked an ad earlier, then enquired another way" />
      </div>

      {(s.untaggedGoogle > 0 || s.untaggedFacebook > 0) && (
        <div className="mt-6 space-y-2 rounded-2xl border border-[#f1d29b] bg-[#fff8eb] p-4 text-sm text-[#7a4a00]">
          {s.untaggedGoogle > 0 && (
            <p>
              <strong>{s.untaggedGoogle} Google Ads lead{s.untaggedGoogle === 1 ? "" : "s"}</strong> came from clicks without a campaign tag. Add the Final URL suffix from the{" "}
              <Link href="/admin/campaigns/links" className="font-semibold underline">link builder</Link> to every campaign.
            </p>
          )}
          {s.untaggedFacebook > 0 && (
            <p>
              <strong>{s.untaggedFacebook} lead{s.untaggedFacebook === 1 ? "" : "s"}</strong> came from Facebook or Instagram links with no UTM tags. These show as Social. If they were ads, add the URL parameters from the{" "}
              <Link href="/admin/campaigns/links" className="font-semibold underline">link builder</Link> to each ad.
            </p>
          )}
        </div>
      )}

      <div className="mt-10 mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">By campaign</h2>
        <div className="flex gap-1 rounded-lg border border-line bg-white p-1 text-sm font-semibold">
          {[undefined, ...AD_PLATFORMS].map((p) => (
            <Link key={p ?? "all"} href={href({ days, platform: p })} className={cn("rounded-md px-3 py-1.5", p === platform ? "bg-ink text-white" : "text-muted hover:text-ink")}>
              {p ? AD_PLATFORM_LABELS[p] : "All"}
            </Link>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <Empty>
          No ad leads in the last {days} days{platform ? ` from ${AD_PLATFORM_LABELS[platform]}` : ""}. Once ads carry the tags from the{" "}
          <Link href="/admin/campaigns/links" className="font-semibold text-vw-blue hover:underline">link builder</Link>, their leads show here.
        </Empty>
      ) : (
        <CampaignTable rows={list} days={days} />
      )}

      <OutcomeReporting days={days} />

      <Card title="How leads are credited" className="mt-6">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>
            <strong className="text-ink">Leads</strong> counts each enquiry once, under the ad the visitor last clicked before enquiring (last click), the way Google Ads and Meta report it. Coming back
            later by typing the address or from a bookmark keeps the ad&apos;s credit; coming back through another ad, Google search or another website moves it.
          </li>
          <li>
            <strong className="text-ink">First click</strong>: enquiries whose first recorded visit came from this campaign. <strong className="text-ink">Assisted</strong>: enquiries this campaign
            reached earlier, which then came in through something else. Both overlap with other campaigns&apos; leads, so they don&apos;t add up to the total.
          </li>
          <li>The site remembers a visitor&apos;s ad clicks for 90 days after their latest visit, on the same phone or computer and browser. Phone calls and walk-ins are not counted.</li>
          <li>Ad platforms count conversions differently (view-throughs, modelled conversions), so their numbers will not match this page exactly. This page shows real enquiries and their outcomes.</li>
        </ul>
      </Card>
    </>
  );
}

function Tile({ label, value, note, href }: { label: string; value: number; note: string; href?: string }) {
  const body = (
    <>
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl font-extrabold">{value}</p>
      <p className="mt-1 text-xs text-muted">{note}</p>
    </>
  );
  return href ? (
    <Link href={href} className="rounded-2xl border border-line bg-white p-5 hover:border-ink/30">{body}</Link>
  ) : (
    <div className="rounded-2xl border border-line bg-white p-5">{body}</div>
  );
}

function CampaignTable({ rows, days }: { rows: CampaignSummary[]; days: number }) {
  return (
    <Table head={["Campaign", "Leads", "Test drive requests", "Test drive or later", "Booked", "Converted", "Lost", "Lead → booked", "First click", "Assisted"]}>
      {rows.map((c) => (
        <tr key={`${c.platform}|${c.key}`}>
          <td className="min-w-64 max-w-[22rem] px-4 py-3">
            <Badge tone={c.platform === "google_ads" ? "blue" : "teal"}>{AD_PLATFORM_LABELS[c.platform]}</Badge>
            <Link href={href({ days, platform: c.platform, campaign: c.key })} className="mt-1 block font-semibold break-all text-vw-blue hover:underline">
              {c.label}
            </Link>
          </td>
          <td className={td}>
            {c.leads > 0 ? (
              <Link href={leadsHref(days, c.platform, c.key)} className="font-semibold hover:underline">{c.leads}</Link>
            ) : (
              0
            )}
          </td>
          <td className={td}>{c.testDriveRequests}</td>
          <td className={td}>{c.testDrivesScheduled}</td>
          <td className={td}>{c.booked}</td>
          <td className={td}>{c.converted}</td>
          <td className={td}>{c.lost}</td>
          <td className={td}>{pct(c.booked, c.leads)}</td>
          <td className={td}>{c.firstClick}</td>
          <td className={td}>{c.assisted}</td>
        </tr>
      ))}
    </Table>
  );
}

function CampaignDetail({ rows, days, platform, campaign, periodLinks }: { rows: Awaited<ReturnType<typeof campaignRows>>; days: number; platform: AdPlatform; campaign: string; periodLinks: ReactNode }) {
  const b = campaignBreakdown(rows, platform, campaign);
  const summary = summariseCampaigns(rows).campaigns.find((c) => c.platform === platform && c.key === campaign);
  const t = b.total;
  const meta = platform === "meta_ads";
  return (
    <>
      <AdminHeader
        back={{ href: href({ days, platform }), label: `${AD_PLATFORM_LABELS[platform]} campaigns` }}
        title={campaignLabel(campaign)}
        subtitle={`${AD_PLATFORM_LABELS[platform]} · last ${days} days`}
        actions={
          <>
            {periodLinks}
            {t.leads > 0 && <AdminLink href={leadsHref(days, platform, campaign)}>View {t.leads} lead{t.leads === 1 ? "" : "s"}</AdminLink>}
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Tile label="Leads (last click)" value={t.leads} note={`${t.sales} sales · ${t.service} service`} />
        <Tile label="Test drive or later" value={t.testDrivesScheduled} note={`${t.testDriveRequests} test drive requests`} />
        <Tile label="Booked / converted" value={t.booked} note={`${pct(t.booked, t.leads)} of leads · ${t.converted} converted`} />
        <Tile label="First click" value={summary?.firstClick ?? 0} note="Journeys this campaign started" />
        <Tile label="Assisted" value={summary?.assisted ?? 0} note="Enquired later through something else" />
      </div>

      {t.leads === 0 ? (
        <Empty>No enquiries came in through this campaign&apos;s last click in the last {days} days.</Empty>
      ) : (
        <div className="mt-10 grid gap-10 xl:grid-cols-2">
          <Section title={meta ? "Ad sets" : "Ad groups"} label={meta ? "Ad set" : "Ad group"} rows={b.adGroups} />
          <Section title="Ads" label="Ad" rows={b.ads} />
          {!meta && <Section title="Keywords" label="Keyword" rows={b.keywords} />}
          <Section title={meta ? "Placements" : "Networks"} label={meta ? "Placement" : "Network"} rows={b.publishers} />
          {!meta && <Section title="Devices" label="Device" rows={b.devices} />}
          <Section title="Models" label="Model" rows={b.models} />
          <Section title="Locations" label="Location" rows={b.locations} />
          <Section title="Landing pages" label="Page" rows={b.landingPages} />
        </div>
      )}
    </>
  );
}

function Section({ title, label, rows }: { title: string; label: string; rows: Breakdown[] }) {
  return (
    <div>
      <h2 className="mb-3 font-display text-lg font-bold">{title}</h2>
      {rows.length === 0 ? (
        <Empty>Not tagged on these clicks.</Empty>
      ) : (
        <Table head={[label, "Leads", "Test drive or later", "Booked", "Lost"]}>
          {rows.map((r) => (
            <tr key={r.label}>
              <td className="max-w-[18rem] px-4 py-3 font-medium break-all">{r.label}</td>
              <td className={td}>{r.leads}</td>
              <td className={td}>{r.testDrivesScheduled}</td>
              <td className={td}>{r.booked}</td>
              <td className={td}>{r.lost}</td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}

/** Reporting qualified, booked and converted leads back to the ad platforms: see lib/leads/conversions.ts. */
async function OutcomeReporting({ days }: { days: number }) {
  const to = new Date();
  const from = new Date(to.getTime() - days * 864e5);
  const [tracking, candidates] = await Promise.all([getActiveTracking(), googleConversionLeads(from)]);
  const names = tracking.outcomeConversions;
  const all = googleConversionRows(candidates, names, { from, to, onlyNew: false });
  const fresh = googleConversionRows(candidates, names, { from, to, onlyNew: true });
  const googleNamed = CONVERSION_OUTCOMES.filter((o) => names[o].googleName);
  const metaOn = metaCapiConfigured(tracking.metaPixelId);
  const metaNamed = CONVERSION_OUTCOMES.filter((o) => names[o].metaEvent);
  let metaSent = 0;
  let metaFailed = 0;
  for (const c of candidates) {
    for (const e of c.history) {
      if (e.conversion?.platform !== "meta_ads" || new Date(e.at) < from) continue;
      if (e.conversion.result === "sent") metaSent += e.conversion.outcomes.length;
      if (e.conversion.result === "failed") metaFailed += e.conversion.outcomes.length;
    }
  }
  const settingsLink = <Link href="/admin/settings" className="font-semibold text-vw-blue hover:underline">Settings</Link>;

  return (
    <Card
      title="Report outcomes to the ad platforms"
      className="mt-6"
      description="So Google Ads and Meta optimise for enquiries that become test drives, bookings and sales, not just form fills. Outcomes follow each lead's status: Qualified (test drive scheduled or later), Booked (booked or converted) and Converted."
    >
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="font-display font-bold">Google Ads: upload file</h3>
          {googleNamed.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No Google Ads conversion names are set. Add them in {settingsLink} → Analytics &amp; advertising.</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted">
                Last {days} days: <strong className="text-ink">{fresh.rows.length}</strong> outcome{fresh.rows.length === 1 ? "" : "s"} from Google Ads clicks not downloaded yet, {all.rows.length} in all.
                {all.braidOnly > 0 && ` ${all.braidOnly} more came from iPhone clicks with only a GBRAID or WBRAID, which Google's file upload doesn't take.`}
                {all.expired > 0 && ` ${all.expired} more are over 90 days after the click, too late for Google.`}
              </p>
              <form method="post" action="/api/admin/campaigns/google-conversions" className="mt-4 flex flex-wrap items-end gap-4">
                <Field label="Outcomes reached in">
                  <Select name="days" defaultValue={String(days)}>
                    {GOOGLE_CONVERSION_PERIODS.map((p) => <option key={p} value={p}>Last {p} days</option>)}
                  </Select>
                </Field>
                <div className="pb-2.5"><Checkbox name="onlyNew" value="1" defaultChecked label="Only outcomes not downloaded before" /></div>
                <AdminButton type="submit">Download CSV</AdminButton>
              </form>
              <p className="mt-3 text-xs text-muted">
                Upload it in Google Ads → Goals → Conversions → Uploads (conversions from clicks). The conversion names ({googleNamed.map((o) => names[o].googleName).join(", ")}) must match conversion actions there; change them in {settingsLink}. Google ignores rows it already has, so overlapping files are safe.
              </p>
            </>
          )}
        </div>
        <div>
          <h3 className="font-display font-bold">Meta: sent automatically</h3>
          {!metaOn ? (
            <p className="mt-2 text-sm text-muted">Off. Set the Meta Pixel ID in {settingsLink} and META_CAPI_ACCESS_TOKEN in the hosting environment to send outcomes through the Conversions API.</p>
          ) : metaNamed.length === 0 ? (
            <p className="mt-2 text-sm text-muted">No Meta event names are set. Add them in {settingsLink} → Analytics &amp; advertising.</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted">
                When a lead from a Meta ad reaches an outcome, the site sends it to Meta straight away as {metaNamed.map((o) => names[o].metaEvent).join(", ")}. Last {days} days:{" "}
                <strong className="text-ink">{metaSent}</strong> sent{metaFailed > 0 && <>, <strong className="text-danger">{metaFailed} failed</strong> (see the lead&apos;s Activity)</>}.
              </p>
              {process.env.META_CAPI_TEST_EVENT_CODE && (
                <p className="mt-2 text-sm text-[#9a5b00]">META_CAPI_TEST_EVENT_CODE is set, so events go to Events Manager → Test events only and don&apos;t count for ads.</p>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
