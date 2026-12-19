import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { cacheLife, cacheTag } from "next/cache";
import { AttributionCapture } from "@/components/analytics/attribution";
import { FloatingCtas } from "@/components/site/floating-ctas";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { getLocations, getSiteSettings, getVehicleSummaries } from "@/lib/data/public";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [site, vehicles, locations] = await Promise.all([getSiteSettings(), getVehicleSummaries(), getLocations()]);
  const service = { phone: site.servicePhone, whatsapp: site.serviceWhatsappNumber || site.whatsappNumber };
  const workshops = locations
    .filter((l) => l.type === "workshop")
    .map((l) => ({ slug: l.slug, name: l.name, phone: l.phone, whatsapp: l.whatsapp }));
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold">
        Skip to content
      </a>
      <Header
        models={vehicles.map((v) => ({ slug: v.slug, shortName: v.shortName, category: v.category }))}
        phone={site.salesPhone}
        logoUrl={site.logoUrl}
        service={service}
        workshops={workshops}
      />
      <main id="main">{children}</main>
      {/* First-party, cookieless page analytics and Core Web Vitals from Vercel. No account IDs needed. */}
      <Analytics />
      <SpeedInsights />
      <SiteFooter />
      <FloatingCtas
        phone={site.salesPhone}
        whatsapp={site.whatsappNumber}
        greeting={site.whatsappGreeting}
        models={vehicles.map((v) => ({ slug: v.slug, name: v.name }))}
        service={service}
        workshops={workshops}
      />
      <AttributionCapture />
    </>
  );
}

async function SiteFooter() {
  "use cache";
  cacheLife("content");
  cacheTag("vehicles", "settings", "locations");
  const [site, vehicles, locations] = await Promise.all([getSiteSettings(), getVehicleSummaries(), getLocations()]);
  return <Footer site={site} vehicles={vehicles} locations={locations} />;
}
