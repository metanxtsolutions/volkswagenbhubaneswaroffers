"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { telHref } from "@/lib/format";
import { servicePageCtas, type ServiceContacts, type WorkshopContacts } from "@/lib/service-pages";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

export type NavModel = { slug: string; shortName: string; category: string };

const NAV = [
  { href: "/", label: "Home" },
  { href: "/cars", label: "Cars", mega: true },
  { href: "/electric-vehicles", label: "Electric Vehicles" },
  { href: "/offers", label: "Offers" },
  { href: "/service", label: "Service" },
  { href: "/about", label: "About Us" },
  { href: "/locations", label: "Locations" },
  { href: "/contact", label: "Contact" },
];

const GROUPS: { key: string; label: string }[] = [
  { key: "suv", label: "SUVs" },
  { key: "hatchback", label: "Hatchbacks" },
  { key: "sedan", label: "Sedans" },
  { key: "electric", label: "Tata.ev" },
];

type Props = { models: NavModel[]; phone: string; logoUrl: string; service: ServiceContacts; workshops: WorkshopContacts[] };

export function Header({ models, phone: salesPhone, logoUrl, service, workshops }: Props) {
  const pathname = usePathname();
  // The service page and workshop pages book a service instead of a test drive, and show the service number.
  const serviceCtas = servicePageCtas(pathname, service, workshops);
  const phone = serviceCtas?.phone || salesPhone;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [mega, setMega] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close menus after navigation (state reset during render, per React guidance).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
    setMega(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled || open || mega ? "bg-ink/92 shadow-[0_1px_0_rgb(255_255_255/0.06)] backdrop-blur-xl" : "bg-gradient-to-b from-ink/70 to-transparent",
      )}
      onMouseLeave={() => setMega(false)}
    >
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <Logo logoUrl={logoUrl} />

        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-0.5 2xl:gap-1">
            {NAV.map((item) => (
              <li key={item.href} onMouseEnter={() => setMega(Boolean(item.mega))}>
                <Link
                  href={item.href}
                  aria-expanded={item.mega ? mega : undefined}
                  onFocus={() => item.mega && setMega(true)}
                  className={cn(
                    "font-display inline-flex items-center gap-1 rounded-full px-2.5 py-2 text-[12px] font-bold whitespace-nowrap uppercase tracking-[0.12em] transition-colors 2xl:px-3",
                    isActive(item.href) ? "text-white" : "text-white/65 hover:text-white",
                  )}
                >
                  {item.label}
                  {item.mega && <ChevronDown className={cn("size-3.5 transition-transform", mega && "rotate-180")} aria-hidden />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {phone && (
            <a href={telHref(phone)} className="hidden items-center gap-2 px-2 text-sm font-semibold text-white/80 hover:text-white lg:flex" aria-label={`Call ${phone}`}>
              <Phone className="size-4" aria-hidden />
              <span className="hidden 2xl:inline">{phone}</span>
            </a>
          )}
          {serviceCtas ? (
            <a href={serviceCtas.bookHref} data-cta="book_service" className={buttonClass("primary", "sm", "hidden sm:inline-flex")}>
              Book a Service
            </a>
          ) : (
            <Link href="/test-drive" className={buttonClass("primary", "sm", "hidden sm:inline-flex")}>
              Book a Test Drive
            </Link>
          )}
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full text-white hover:bg-white/10 xl:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Desktop models panel */}
      <AnimatePresence>
        {mega && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-x-0 top-[72px] hidden border-t border-white/5 bg-ink/96 backdrop-blur-xl xl:block"
          >
            <div className="container-x grid grid-cols-4 gap-8 py-10">
              {GROUPS.map((g) => {
                const list = models.filter((m) => m.category === g.key);
                if (!list.length) return null;
                return (
                  <div key={g.key}>
                    <Link href={`/cars/category/${g.key}`} className={cn("eyebrow mb-4 block", g.key === "electric" ? "text-ev-bright" : "text-tata-bright")}>
                      {g.label}
                    </Link>
                    <ul className="space-y-2.5">
                      {list.map((m) => (
                        <li key={m.slug}>
                          <Link href={`/cars/${m.slug}`} className="font-display text-lg font-bold text-white/80 transition-colors hover:text-white">
                            {m.shortName}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
            <div className="container-x flex items-center justify-between border-t border-white/5 py-4 text-sm text-white/60">
              <span>Compare models, request current prices and book a test drive.</span>
              <div className="flex gap-4">
                <Link href="/cars" className="font-semibold text-white hover:underline">All cars →</Link>
                <Link href="/compare" className="font-semibold text-white hover:underline">Compare →</Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile menu. Not `fixed`: the open header's backdrop-filter makes it the containing
          block for fixed children, which collapsed the panel to 0px tall. */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-0 top-full h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain bg-ink xl:hidden"
          >
            <nav aria-label="Mobile" className="container-x py-6">
              <ul className="divide-y divide-white/5">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={cn("font-display block py-4 text-xl font-bold", isActive(item.href) ? "text-white" : "text-white/70")}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-8 grid grid-cols-2 gap-3">
                {models.slice(0, 16).map((m) => (
                  <Link key={m.slug} href={`/cars/${m.slug}`} className="rounded-xl border border-white/10 px-4 py-3 text-sm font-semibold text-white/80">
                    {m.shortName}
                  </Link>
                ))}
              </div>
              {serviceCtas ? (
                // Same page, so the path does not change: close the menu here.
                <a href={serviceCtas.bookHref} data-cta="book_service" onClick={() => setOpen(false)} className={buttonClass("primary", "lg", "mt-8 w-full")}>
                  Book a Service
                </a>
              ) : (
                <Link href="/test-drive" className={buttonClass("primary", "lg", "mt-8 w-full")}>
                  Book a Test Drive
                </Link>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
