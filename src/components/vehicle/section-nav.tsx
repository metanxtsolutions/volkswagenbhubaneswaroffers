"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Sticky in-page navigation that highlights the section in view. */
export function SectionNav({ items, accent = "tata" }: { items: { id: string; label: string }[]; accent?: "tata" | "ev" }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [items]);

  return (
    <nav aria-label="On this page" className="sticky top-[72px] z-30 border-b border-line bg-white/90 backdrop-blur-xl">
      <div className="container-x flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
        {items.map((it) => (
          <a
            key={it.id}
            href={`#${it.id}`}
            className={cn(
              "font-display shrink-0 rounded-full px-4 py-2 text-[12px] font-bold tracking-wide whitespace-nowrap transition-colors",
              active === it.id ? (accent === "ev" ? "bg-ev-strong text-white" : "bg-ink text-white") : "text-muted hover:text-ink",
            )}
          >
            {it.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
