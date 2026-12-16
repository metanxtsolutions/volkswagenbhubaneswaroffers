import { AdminHeader, Card } from "@/components/admin/ui";
import { UtmBuilder } from "@/components/admin/utm-builder";
import { requireAdmin } from "@/lib/auth/dal";
import { getFormOptions } from "@/lib/data/public";
import { siteUrl } from "@/lib/utils";

export const metadata = { title: "Link builder" };

export default async function LinkBuilderPage() {
  await requireAdmin();
  const { vehicles, locations } = await getFormOptions();
  const defaultMonth = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(new Date());
  const pages = [
    { path: "/test-drive", label: "Book a test drive", group: "Booking pages" },
    { path: "/offers", label: "Offers", group: "Booking pages" },
    { path: "/service", label: "Service booking", group: "Booking pages" },
    { path: "/finance", label: "Finance and EMI", group: "Booking pages" },
    { path: "/exchange", label: "Exchange", group: "Booking pages" },
    { path: "/insurance", label: "Insurance", group: "Booking pages" },
    { path: "/used-cars", label: "Das WeltAuto pre-owned cars", group: "Booking pages" },
    { path: "/contact", label: "Contact", group: "Booking pages" },
    { path: "/", label: "Homepage", group: "Booking pages" },
    { path: "/lp/volkswagen-offers", label: "Campaign page: Volkswagen offers", group: "Campaign landing pages" },
    { path: "/lp/taigun", label: "Campaign page: Taigun", group: "Campaign landing pages" },
    { path: "/lp/virtus", label: "Campaign page: Virtus", group: "Campaign landing pages" },
    { path: "/lp/tayron", label: "Campaign page: Tayron R-Line", group: "Campaign landing pages" },
    { path: "/lp/tiguan", label: "Campaign page: Tiguan R-Line", group: "Campaign landing pages" },
    { path: "/lp/golf-gti", label: "Campaign page: Golf GTI", group: "Campaign landing pages" },
    { path: "/lp/test-drive", label: "Campaign page: test drive", group: "Campaign landing pages" },
    { path: "/cars", label: "All cars", group: "Models" },
    ...vehicles.map((v) => ({ path: `/cars/${v.slug}`, label: v.name, group: "Models" })),
    { path: "/volkswagen-showroom", label: "Volkswagen showroom", group: "Locations" },
    { path: "/locations", label: "All showrooms and workshops", group: "Locations" },
    ...locations.map((l) => ({ path: `/locations/${l.slug}`, label: l.name, group: "Locations" })),
  ];

  return (
    <>
      <AdminHeader
        back={{ href: "/admin/campaigns", label: "Campaigns" }}
        title="Link builder"
        subtitle="Campaign names and tracking tags for Google Ads, Meta ads and shared links, so every enquiry shows which campaign, ad set and ad it came from."
      />
      <UtmBuilder siteUrl={siteUrl("/").replace(/\/$/, "")} vehicles={vehicles} pages={pages} defaultMonth={defaultMonth} />
      <Card title="Naming rules" className="mt-6">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>
            Campaign names follow <code className="rounded bg-mist px-1">platform_objective_model_audience_area_month</code>, all lowercase, hyphens inside a part and underscores between
            parts. The same name in the ad platform and on the site makes reports line up.
          </li>
          <li>Don&apos;t rename a running campaign: its earlier leads stay under the old name. Start a new month&apos;s campaign under a new name instead.</li>
          <li>One tagging setup per click: never add UTM tags to the Final URL or Website URL as well as the suffix or URL parameters.</li>
          <li>Ads that open WhatsApp or a Meta lead form never reach the website, so they don&apos;t show here; track those in Ads Manager.</li>
        </ul>
      </Card>
    </>
  );
}
