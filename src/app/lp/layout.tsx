import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Link from "next/link";
import { AttributionCapture } from "@/components/analytics/attribution";
import { Logo } from "@/components/site/logo";
import { buttonClass } from "@/components/ui/button";
import { BRAND } from "@/lib/brand";
import { getLocations, getSiteSettings } from "@/lib/data/public";
import { telHref } from "@/lib/format";
import { fullAddress, LOCATION_TYPE_LABELS } from "@/lib/maps";

/**
 * Distraction-free shell for paid traffic: no site navigation, one call action, a compact legal footer.
 * The page adds its own sticky Call / WhatsApp / Get offer bar. AttributionCapture stores the UTM tags and click IDs
 * (such as gclid and fbclid) so the lead form submits them with the enquiry.
 */
export default async function LandingLayout({ children }: LayoutProps<"/lp">) {
  const [site, locations] = await Promise.all([getSiteSettings(), getLocations()]);
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-hairline bg-white/95 backdrop-blur-xl">
        <div className="shell flex h-16 items-center justify-between gap-4">
          <Logo logoUrl={site.logoUrl} tone="dark" />
          {site.salesPhone && (
            <a href={telHref(site.salesPhone)} data-cta="lp_header_call" className={buttonClass("primary", "sm", "sm:h-11 sm:px-6 sm:text-sm")}>
              <span className="sm:hidden">Call us</span>
              <span className="hidden sm:inline">Call {site.salesPhone}</span>
            </a>
          )}
        </div>
      </header>

      <main id="main" className="pb-20 md:pb-0">
        {children}
      </main>
      <Analytics />
      <SpeedInsights />

      <footer className="border-t border-hairline bg-mist pb-20 md:pb-0">
        <div className="shell py-12">
          <div className="grid gap-8 sm:grid-cols-2">
            {locations.map((l) => (
              <div key={l.slug}>
                <p className="kicker">{LOCATION_TYPE_LABELS[l.type]}</p>
                <p className="mt-3 text-vw-blue">{l.name}</p>
                <address className="mt-1 text-sm leading-relaxed not-italic text-ink-soft">{l.addressLine ? fullAddress(l) : `${l.locality}, ${l.city}`}</address>
                {(l.phone || site.salesPhone) && (
                  <p className="mt-2 text-sm">
                    <a href={telHref(l.phone || site.salesPhone)} className="text-vw-blue underline underline-offset-4">
                      {l.phone || site.salesPhone}
                    </a>
                  </p>
                )}
                {l.hours.length > 0 && <p className="mt-1 text-xs text-ink-faint">{l.hours.map((h) => `${h.days}: ${h.hours}`).join(" | ")}</p>}
              </div>
            ))}
          </div>
          <p className="mt-10 max-w-4xl text-[11px] leading-relaxed text-ink-faint">
            {BRAND.name} is an authorised {BRAND.oemCountryName} dealer. This is not the official website of {BRAND.oemCountryName}. Volkswagen and the model names used here
            are trademarks of Volkswagen AG. Prices, offers and specifications can change without notice; confirm the final on-road price with our sales team before booking.
          </p>
          <p className="mt-4 text-[11px] text-ink-faint">
            <Link href="/privacy-policy" className="underline underline-offset-4 hover:text-vw-blue">Privacy policy</Link>
            <span className="mx-3">|</span>
            <Link href="/terms" className="underline underline-offset-4 hover:text-vw-blue">Terms of use</Link>
          </p>
        </div>
      </footer>
      <AttributionCapture />
    </>
  );
}
