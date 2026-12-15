import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import type { Location } from "@/db/schema";
import type { VehicleSummary } from "@/lib/data/public";
import { telHref } from "@/lib/format";
import { networkAreas, networkCounts } from "@/lib/maps";
import type { SiteSettings } from "@/lib/settings-types";
import { Logo } from "./logo";

export function Footer({ site, vehicles, locations }: { site: SiteSettings; vehicles: VehicleSummary[]; locations: Location[] }) {
  const ice = vehicles.filter((v) => !v.isElectric);
  const ev = vehicles.filter((v) => v.isElectric);
  const socials = Object.entries(site.socials).filter(([, url]) => url);

  return (
    <footer className="bg-ink pb-28 text-white/70 lg:pb-0">
      <div className="container-x grid gap-12 py-16 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo logoUrl={site.logoUrl} />
          <p className="mt-6 max-w-sm text-sm leading-6">
            {site.brandName} is an authorised dealer of TATA Motors passenger vehicles, serving Kolkata and surrounding areas in West Bengal.
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            {site.salesPhone && (
              <li>
                <a href={telHref(site.salesPhone)} className="flex items-center gap-3 hover:text-white">
                  <Phone className="size-4 text-tata-bright" aria-hidden /> Sales: {site.salesPhone}
                </a>
              </li>
            )}
            {site.servicePhone && (
              <li>
                <a href={telHref(site.servicePhone)} className="flex items-center gap-3 hover:text-white">
                  <Phone className="size-4 text-tata-bright" aria-hidden /> Service: {site.servicePhone}
                </a>
              </li>
            )}
            {site.salesEmail && (
              <li>
                <a href={`mailto:${site.salesEmail}`} className="flex items-center gap-3 hover:text-white">
                  <Mail className="size-4 text-tata-bright" aria-hidden /> {site.salesEmail}
                </a>
              </li>
            )}
            {locations.length > 0 && (
              <li>
                <Link href="/locations" className="flex items-start gap-3 hover:text-white">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-tata-bright" aria-hidden />
                  <span>
                    {networkCounts(locations)} across {networkAreas(locations)} →
                  </span>
                </Link>
              </li>
            )}
          </ul>
        </div>

        <FooterCol title="TATA cars" links={[...ice.map((v) => ({ href: `/cars/${v.slug}`, label: v.shortName })), { href: "/compare", label: "Compare cars" }]} className="lg:col-span-2" />
        <FooterCol title="Tata.ev" links={[...ev.map((v) => ({ href: `/cars/${v.slug}`, label: v.shortName })), { href: "/electric-vehicles", label: "EV ownership" }]} className="lg:col-span-2" />
        <FooterCol
          title="Buy & own"
          className="lg:col-span-2"
          links={[
            { href: "/test-drive", label: "Book a test drive" },
            { href: "/finance", label: "Car loan & EMI calculator" },
            { href: "/exchange", label: "Exchange your car" },
            { href: "/offers", label: "Offers" },
            { href: "/service", label: "Book a service" },
            { href: "/insurance", label: "Car insurance" },
            { href: "/accessories", label: "Genuine accessories" },
          ]}
        />
        <FooterCol
          title="Company"
          className="lg:col-span-2"
          links={[
            { href: "/about", label: "About OSL Future" },
            { href: "/locations", label: "Showrooms & workshops" },
            { href: "/contact", label: "Contact us" },
            { href: "/faq", label: "FAQs" },
            { href: "/news", label: "News & updates" },
            { href: "/privacy-policy", label: "Privacy policy" },
            { href: "/terms", label: "Terms of use" },
          ]}
        />
      </div>

      <div className="border-t border-white/5">
        <div className="container-x space-y-3 py-8 text-xs leading-5 text-white/45">
          <p>
            Prices shown are ex-showroom, as published by TATA Motors on tata.cars / ev.tata.cars on the date stated, and are subject to change without notice.
            On-road prices in Kolkata include registration, insurance and other charges. Specifications, features and colours vary by variant. Images and
            illustrations are indicative. Please confirm current prices, offers and availability with our team before purchase.
          </p>
          <p>
            Beware of fraud: OSL Future will never ask you to pay a booking amount into a personal bank account or through an unofficial website. Official
            TATA Motors information is available at tata.cars. TATA, the TATA logo and model names are trademarks of their respective owners and are used
            here by an authorised dealer.
          </p>
          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1 sm:flex-row sm:gap-3">
              <span>© {new Date().getFullYear()} {site.dealerName}. All rights reserved.</span>
              <span>
                Powered by <span className="font-semibold text-white/70">AutoSutra</span>
              </span>
            </div>
            {socials.length > 0 && (
              <ul className="flex gap-4">
                {socials.map(([name, url]) => (
                  <li key={name}>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="capitalize hover:text-white">
                      {name}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links, className }: { title: string; links: { href: string; label: string }[]; className?: string }) {
  return (
    <div className={className}>
      <p className="eyebrow mb-5 text-white">{title}</p>
      <ul className="space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="hover:text-white">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
