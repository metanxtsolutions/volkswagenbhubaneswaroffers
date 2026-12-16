import Link from "next/link";
import { Arrow } from "@/components/ui/arrow";
import type { Location } from "@/db/schema";
import { BRAND } from "@/lib/brand";
import type { VehicleSummary } from "@/lib/data/public";
import { telHref } from "@/lib/format";
import { fullAddress, LOCATION_TYPE_LABELS } from "@/lib/maps";
import { cities } from "@/lib/odisha-cities";
import type { SiteSettings } from "@/lib/settings-types";
import { Logo } from "./logo";

const LOCATION_KIND: Record<Location["type"], string> = {
  showroom: "Sales showroom",
  workshop: "Service centre",
  showroom_workshop: LOCATION_TYPE_LABELS.showroom_workshop,
};

type Column = { title: string; links: { href: string; label: string }[] };

export function Footer({ site, vehicles, locations }: { site: SiteSettings; vehicles: VehicleSummary[]; locations: Location[] }) {
  const socials = Object.entries(site.socials).filter(([, url]) => url);
  const year = new Date().getFullYear();

  const columns: Column[] = [
    {
      title: "Models",
      links: [...vehicles.map((v) => ({ href: `/cars/${v.slug}`, label: v.name })), { href: "/compare", label: "Compare models" }],
    },
    {
      title: "Buying",
      links: [
        { href: "/offers", label: "Current offers" },
        { href: "/test-drive", label: "Book a test drive" },
        { href: "/finance", label: "Finance and EMI" },
        { href: "/exchange", label: "Exchange your car" },
        { href: "/insurance", label: "Car insurance" },
        { href: "/used-cars", label: "Das WeltAuto" },
      ],
    },
    {
      title: "Owning",
      links: [
        { href: "/service", label: "Service and maintenance" },
        { href: "/accessories", label: "Genuine accessories" },
        { href: "/news", label: "News and updates" },
        { href: "/faq", label: "FAQs" },
      ],
    },
    {
      title: "Dealership",
      links: [
        { href: "/about", label: "About us" },
        { href: "/locations", label: "Showroom and service centre" },
        { href: "/contact", label: "Contact" },
        { href: "/privacy-policy", label: "Privacy policy" },
        { href: "/terms", label: "Terms of use" },
      ],
    },
  ];

  return (
    <footer className="surface-dark bg-vw-blue pb-24 text-white lg:pb-0">
      <div className="shell grid gap-14 py-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)] lg:py-20">
        <div>
          <Logo logoUrl={site.logoUrl} tone="light" />
          <p className="mt-7 max-w-sm text-sm leading-relaxed text-white/65">
            Authorised {BRAND.oemCountryName} sales and service partner for {BRAND.city} and {BRAND.state}.
          </p>

          {locations.length > 0 && (
            <div className="mt-10 grid gap-8">
              {locations.map((l) => {
                const phone = l.phone || (l.type === "workshop" ? site.servicePhone : site.salesPhone);
                return (
                  <div key={l.slug}>
                    <p className="text-[10px] font-semibold tracking-[0.18em] text-vw-cyan uppercase">{LOCATION_KIND[l.type]}</p>
                    <p className="mt-3 text-sm font-medium text-white">
                      <Link href={`/locations/${l.slug}`} className="transition-colors hover:text-vw-cyan">
                        {l.name}
                      </Link>
                    </p>
                    <address className="mt-1 text-sm leading-relaxed text-white/70 not-italic">{fullAddress(l)}</address>
                    {phone && (
                      <p className="mt-2">
                        <a href={telHref(phone)} className="text-sm text-white transition-colors hover:text-vw-cyan">
                          {phone}
                        </a>
                      </p>
                    )}
                    {l.hours.length > 0 && <p className="mt-1 text-xs text-white/55">{l.hours.map((h) => `${h.days}: ${h.hours}`).join(" | ")}</p>}
                  </div>
                );
              })}
            </div>
          )}

          {(site.salesEmail || site.serviceEmail) && (
            <ul className="mt-8 space-y-1 text-sm">
              {[site.salesEmail, site.serviceEmail]
                .filter((e, i, all) => e && all.indexOf(e) === i)
                .map((email) => (
                  <li key={email}>
                    <a href={`mailto:${email}`} className="text-white/70 transition-colors hover:text-vw-cyan">
                      {email}
                    </a>
                  </li>
                ))}
            </ul>
          )}
        </div>

        <div className="grid gap-10 sm:grid-cols-2 xl:grid-cols-4">
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="font-sans text-[10px] font-semibold tracking-[0.18em] text-white/55 uppercase">{c.title}</h2>
              <ul className="mt-5 grid gap-3">
                {c.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-white/75 transition-colors hover:text-vw-cyan">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10">
        <nav aria-label={`${BRAND.oem} across ${BRAND.state}`} className="shell py-10">
          <h2 className="font-sans text-[10px] font-semibold tracking-[0.18em] text-white/55 uppercase">
            {BRAND.oem} across {BRAND.state}
          </h2>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2.5">
            {cities.map((city) => (
              <li key={city.slug}>
                <Link href={`/volkswagen-showroom/${city.slug}`} className="text-xs text-white/65 transition-colors hover:text-vw-cyan">
                  {city.name}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/locations" className="arrow-link mt-6 text-xs">
            Showroom and service centre <Arrow />
          </Link>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="shell flex flex-col gap-5 py-8 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {site.dealerName || BRAND.name}. All rights reserved.
          </p>
          <ul className="flex flex-wrap gap-6">
            {socials.map(([name, url]) => (
              <li key={name}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="capitalize transition-colors hover:text-vw-cyan">
                  {name}
                </a>
              </li>
            ))}
            <li>
              <Link href="/privacy-policy" className="transition-colors hover:text-vw-cyan">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition-colors hover:text-vw-cyan">
                Terms
              </Link>
            </li>
            <li>
              <Link href="/photo-credits" className="transition-colors hover:text-vw-cyan">
                Photo credits
              </Link>
            </li>
          </ul>
        </div>
        <div className="shell pb-10 text-[11px] leading-relaxed text-white/50">
          <p>
            This website is operated by an authorised {BRAND.oem} sales and service partner for {BRAND.city} and {BRAND.state}. It is not the official
            national website of {BRAND.oemCountryName}. {BRAND.oem}, the {BRAND.oem} logo and all model names are trademarks of Volkswagen AG, used here to
            describe the vehicles we retail and service. Prices shown are ex-showroom as published by {BRAND.oemCountryName} on the date stated, and offers,
            specifications, colours and availability can change without notice. Images and illustrations are indicative. Please confirm the final on-road
            price and specification with our team before booking.
          </p>
        </div>
      </div>
    </footer>
  );
}
