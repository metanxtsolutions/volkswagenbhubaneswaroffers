"use client";

import { Phone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Arrow } from "@/components/ui/arrow";
import { buttonClass } from "@/components/ui/button";
import { CATEGORY_LABELS, telHref } from "@/lib/format";
import { servicePageCtas, type ServiceContacts, type WorkshopContacts } from "@/lib/service-pages";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

type NavModel = { slug: string; shortName: string; category: string };

/** Volkswagen India's navigation order. Models opens the range panel; the rest are plain links. */
const NAV = [
  { href: "/cars", label: "Models", models: true },
  { href: "/offers", label: "Offers" },
  { href: "/finance", label: "Finance" },
  { href: "/service", label: "Service" },
  { href: "/accessories", label: "Accessories" },
  { href: "/used-cars", label: "Das WeltAuto" },
  { href: "/about", label: "About" },
];

const UTILITY = [
  { href: "/locations", label: "Locations" },
  { href: "/contact", label: "Contact" },
];

type Props = {
  models: NavModel[];
  phone: string;
  logoUrl: string;
  service: ServiceContacts;
  workshops: WorkshopContacts[];
  hours: string;
};

function groupModels(models: NavModel[]) {
  return Object.entries(CATEGORY_LABELS)
    .map(([key, label]) => ({ key, label, items: models.filter((m) => m.category === key) }))
    .filter((g) => g.items.length > 0);
}

export function HeaderBar({ models, phone: salesPhone, logoUrl, service, workshops, hours }: Props) {
  const pathname = usePathname();
  // The service page and workshop pages book a service instead of a test drive, and show the service number.
  const serviceCtas = servicePageCtas(pathname, service, workshops);
  const phone = serviceCtas?.phone || salesPhone;
  const groups = groupModels(models);

  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState(false);
  const panelId = useId();
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close both menus after navigation (state reset during render, per React guidance).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenu(false);
    setPanel(false);
  }

  // Full-screen menu: lock page scroll, move focus in, close on Escape and hand focus back on close.
  useEffect(() => {
    if (!menu) return;
    const toggle = menuButton.current;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      toggle?.focus();
    };
  }, [menu]);

  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel]);

  const isActive = (href: string) =>
    href === "/cars" ? pathname.startsWith("/cars") || pathname.startsWith("/compare") : pathname === href || pathname.startsWith(`${href}/`);

  const primaryCta = serviceCtas ? (
    <a href={serviceCtas.bookHref} data-cta="book_service" className={buttonClass("primary", "md", "hidden sm:inline-flex")}>
      Book a service
    </a>
  ) : (
    <Link href="/test-drive" className={buttonClass("primary", "md", "hidden sm:inline-flex")}>
      Book a test drive
    </Link>
  );

  const navLink = "relative inline-block py-2 text-[13px] leading-5 font-medium tracking-wide transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:bg-vw-cyan-deep after:transition-transform after:duration-300";

  return (
    <>
      {/* Utility bar: dealer actions, the OEM convention. Scrolls away; the main bar below stays. */}
      <div className="hidden bg-vw-blue text-white lg:block">
        <div className="shell flex h-10 items-center justify-between gap-6 text-xs">
          <p className="truncate text-white/75">{hours}</p>
          <div className="flex shrink-0 items-center gap-6">
            {UTILITY.map((item) => (
              <Link key={item.href} href={item.href} className="text-white/75 transition-colors hover:text-vw-cyan">
                {item.label}
              </Link>
            ))}
            {phone && (
              <a href={telHref(phone)} className="inline-flex items-center gap-1.5 font-medium text-white transition-colors hover:text-vw-cyan">
                <Phone className="size-3.5" aria-hidden />
                {serviceCtas ? "Service" : "Sales"} {phone}
              </a>
            )}
          </div>
        </div>
      </div>

      <header
        className={cn("sticky top-0 z-50 border-b bg-white transition-colors duration-300", scrolled || panel ? "border-hairline" : "border-transparent")}
        onMouseLeave={() => setPanel(false)}
      >
        <div className="shell flex h-[var(--header-h)] items-center justify-between gap-6">
          <Logo logoUrl={logoUrl} tone="dark" />

          <nav aria-label="Main" className="hidden xl:block">
            <ul className="flex items-center gap-7">
              {NAV.map((item) => (
                <li key={item.href}>
                  {item.models ? (
                    <button
                      type="button"
                      aria-expanded={panel}
                      aria-controls={panelId}
                      onClick={() => setPanel((v) => !v)}
                      onMouseEnter={() => setPanel(true)}
                      className={cn(
                        navLink,
                        "cursor-pointer",
                        isActive(item.href) || panel ? "text-vw-blue after:scale-x-100" : "text-ink-soft after:scale-x-0 hover:text-vw-blue hover:after:scale-x-100",
                      )}
                    >
                      {item.label}
                    </button>
                  ) : (
                    <Link
                      href={item.href}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      onMouseEnter={() => setPanel(false)}
                      className={cn(
                        navLink,
                        isActive(item.href) ? "text-vw-blue after:scale-x-100" : "text-ink-soft after:scale-x-0 hover:text-vw-blue hover:after:scale-x-100",
                      )}
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {phone && (
              <a
                href={telHref(phone)}
                aria-label={`Call ${serviceCtas ? "service" : "sales"} on ${phone}`}
                className="grid size-11 place-items-center rounded-full text-vw-blue transition-colors hover:bg-mist lg:hidden"
              >
                <Phone className="size-[18px]" aria-hidden />
              </a>
            )}
            {primaryCta}
            <button
              ref={menuButton}
              type="button"
              onClick={() => setMenu(true)}
              aria-expanded={menu}
              aria-controls={menuId}
              aria-label="Open menu"
              className="flex size-11 items-center justify-center rounded-full border border-hairline text-vw-blue transition-colors hover:border-vw-blue xl:hidden"
            >
              <span className="relative block h-3 w-5" aria-hidden>
                <span className="absolute top-0 left-0 block h-px w-5 bg-current" />
                <span className="absolute top-1.5 left-0 block h-px w-5 bg-current" />
                <span className="absolute top-3 left-0 block h-px w-5 bg-current" />
              </span>
            </button>
          </div>
        </div>

        {/* Models panel (desktop): the range by category, plus the two ways to go further. */}
        <div id={panelId} className={cn("absolute inset-x-0 top-full border-b border-hairline bg-white", panel ? "hidden xl:block" : "hidden")}>
          <div className="shell grid grid-cols-12 gap-10 py-12">
            {groups.map((g) => (
              <div key={g.key} className="col-span-3">
                <Link href={`/cars/category/${g.key}`} className="kicker hover:text-vw-blue">
                  {g.label}
                </Link>
                <ul className="mt-5 space-y-3">
                  {g.items.map((m) => (
                    <li key={m.slug}>
                      <Link href={`/cars/${m.slug}`} className="font-display text-2xl font-light tracking-tight text-vw-blue transition-colors hover:text-vw-cyan-deep">
                        {m.shortName}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="col-span-3 col-start-10 border-l border-hairline pl-10">
              <p className="kicker">Explore</p>
              <ul className="mt-5 space-y-3 text-sm">
                <li>
                  <Link href="/cars" className="arrow-link">All models <Arrow /></Link>
                </li>
                <li>
                  <Link href="/compare" className="arrow-link">Compare models <Arrow /></Link>
                </li>
                <li>
                  <Link href="/test-drive" className="arrow-link">Book a test drive <Arrow /></Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </header>

      {/* Full-screen menu (below xl). */}
      {menu && (
        <div id={menuId} role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-[70] flex flex-col bg-white xl:hidden">
          <div className="shell flex h-[var(--header-h)] shrink-0 items-center justify-between gap-6 border-b border-hairline">
            <Logo logoUrl={logoUrl} tone="dark" />
            <button
              ref={closeButton}
              type="button"
              onClick={() => setMenu(false)}
              aria-label="Close menu"
              className="flex size-11 items-center justify-center rounded-full border border-hairline text-vw-blue transition-colors hover:border-vw-blue"
            >
              <span className="relative block h-3 w-5" aria-hidden>
                <span className="absolute top-1.5 left-0 block h-px w-5 rotate-45 bg-current" />
                <span className="absolute top-1.5 left-0 block h-px w-5 -rotate-45 bg-current" />
              </span>
            </button>
          </div>

          <nav aria-label="Mobile" className="flex-1 overflow-y-auto overscroll-contain">
            <div className="shell pt-4 pb-12">
              <ul>
                {NAV.map((item) => (
                  <li key={item.href} className="border-b border-hairline">
                    <Link
                      href={item.href}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className="font-display flex items-center justify-between py-4 text-2xl font-light tracking-tight text-vw-blue"
                    >
                      {item.models ? "All models" : item.label}
                      <Arrow className="text-vw-cyan-deep" />
                    </Link>
                    {item.models && groups.length > 0 && (
                      <div className="grid grid-cols-2 gap-x-6 gap-y-5 pb-6 sm:grid-cols-3">
                        {groups.map((g) => (
                          <div key={g.key}>
                            <Link href={`/cars/category/${g.key}`} className="kicker">
                              {g.label}
                            </Link>
                            <ul className="mt-2 space-y-1.5">
                              {g.items.map((m) => (
                                <li key={m.slug}>
                                  <Link href={`/cars/${m.slug}`} className="block py-1 text-[15px] text-ink transition-colors hover:text-vw-cyan-deep">
                                    {m.shortName}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>

              <ul className="mt-6 grid gap-1">
                {[...UTILITY, { href: "/compare", label: "Compare models" }, { href: "/news", label: "News" }].map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="block py-2 text-[15px] text-ink-soft transition-colors hover:text-vw-blue">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
              {hours && <p className="mt-6 text-sm text-ink-faint">{hours}</p>}

              <div className="mt-8 grid gap-3">
                {serviceCtas ? (
                  // Same page, so the path does not change: close the menu here.
                  <a href={serviceCtas.bookHref} data-cta="book_service" onClick={() => setMenu(false)} className={buttonClass("primary", "lg", "w-full")}>
                    Book a service
                  </a>
                ) : (
                  <Link href="/test-drive" className={buttonClass("primary", "lg", "w-full")}>
                    Book a test drive
                  </Link>
                )}
                {phone && (
                  <a href={telHref(phone)} className={buttonClass("secondary", "lg", "w-full")}>
                    <Phone className="size-4" aria-hidden /> Call {serviceCtas ? "service" : "sales"} {phone}
                  </a>
                )}
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
