"use client";

import { Building2, Car, FileText, Gauge, Home, Image as ImageIcon, LogOut, Megaphone, Menu, PhoneCall, Quote, Search, Settings, Tag, TrendingUp, Users, Inbox, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/lib/admin/actions/auth";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: LucideIcon; adminOnly?: boolean; children?: { href: string; label: string }[] };

const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: Gauge },
  {
    href: "/admin/leads",
    label: "Leads",
    icon: Inbox,
    // The segment lists in lib/leads/segment.ts (SEGMENT_PATHS); not imported here to keep the schema out of the client bundle.
    children: [
      { href: "/admin/leads/sales", label: "Sales" },
      { href: "/admin/leads/after-sales", label: "After-sales" },
    ],
  },
  { href: "/admin/calls", label: "Calls", icon: PhoneCall },
  { href: "/admin/growth", label: "Growth", icon: TrendingUp },
  { href: "/admin/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/admin/vehicles", label: "Vehicles", icon: Car },
  { href: "/admin/offers", label: "Offers", icon: Tag },
  { href: "/admin/banners", label: "Banners", icon: ImageIcon },
  { href: "/admin/locations", label: "Locations", icon: Building2 },
  { href: "/admin/posts", label: "News & blog", icon: FileText },
  { href: "/admin/testimonials", label: "Testimonials", icon: Quote },
  { href: "/admin/homepage", label: "Homepage", icon: Home },
  { href: "/admin/seo", label: "SEO", icon: Search },
  { href: "/admin/settings", label: "Settings", icon: Settings, adminOnly: true },
  { href: "/admin/users", label: "Users", icon: Users, adminOnly: true },
];

export function Sidebar({ user }: { user: { name: string; role: "admin" | "marketing" } | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => !n.adminOnly || user?.role === "admin");
  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));
  const link = (on: boolean) => cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors", on ? "bg-white/10 text-white shadow-[inset_3px_0_0_#00b0f0]" : "text-white/65 hover:bg-white/5 hover:text-white");

  return (
    <>
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/10 bg-vw-blue px-4 text-white lg:hidden">
        <span className="font-display text-[15px] font-normal">Volkswagen Bhubaneswar <span className="text-xs font-medium tracking-wide text-vw-cyan uppercase">Admin</span></span>
        <button type="button" aria-label="Menu" onClick={() => setOpen((v) => !v)} className="grid size-9 place-items-center">
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>
      <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-vw-blue text-white transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex h-16 items-center px-6">
          <Link href="/admin" className="font-display leading-tight">
            <span className="block text-[17px] font-normal">Volkswagen Bhubaneswar</span>
            <span className="block text-[11px] font-medium tracking-[0.14em] text-vw-cyan uppercase">Admin</span>
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-2">
          <ul className="space-y-0.5">
            {items.map((n) =>
              n.children ? (
                <li key={n.href}>
                  <p id={`nav-${n.label}`} className={cn("flex items-center gap-3 px-3 pt-2.5 pb-1.5 text-sm font-medium", active(n.href) ? "text-white" : "text-white/60")}>
                    <n.icon className="size-4" aria-hidden /> {n.label}
                  </p>
                  <ul aria-labelledby={`nav-${n.label}`} className="ml-5 space-y-0.5 border-l border-white/10 pl-2">
                    {n.children.map((c) => (
                      <li key={c.href}>
                        <Link href={c.href} onClick={() => setOpen(false)} aria-current={active(c.href) ? "page" : undefined} className={cn(link(active(c.href)), "py-2")}>
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ) : (
                <li key={n.href}>
                  <Link href={n.href} onClick={() => setOpen(false)} className={link(active(n.href))}>
                    <n.icon className="size-4" aria-hidden /> {n.label}
                  </Link>
                </li>
              ),
            )}
          </ul>
        </nav>
        <div className="border-t border-white/10 p-4">
          {user && (
            <p className="mb-3 text-sm">
              <span className="block font-semibold">{user.name}</span>
              <span className="text-xs text-white/50 capitalize">{user.role}</span>
            </p>
          )}
          <div className="flex gap-2">
            <Link href="/" target="_blank" className="flex-1 rounded-lg border border-white/15 px-3 py-2 text-center text-xs font-semibold text-white/80 hover:text-white">View site</Link>
            <form action={logout}>
              <button className="flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 hover:text-white">
                <LogOut className="size-3.5" aria-hidden /> Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>
      {open && <button type="button" aria-label="Close menu" className="fixed inset-0 z-40 bg-vw-blue/40 lg:hidden" onClick={() => setOpen(false)} />}
    </>
  );
}
