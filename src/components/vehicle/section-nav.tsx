"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Sticky in-page navigation directly under the header. The section in view is underlined.
 * `accent` is accepted for older callers and no longer changes anything.
 */
export function SectionNav({ items }: { items: { id: string; label: string }[]; accent?: string }) {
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
    <nav aria-label="On this page" className="sticky top-[var(--header-h)] z-30 border-b border-hairline bg-white">
      <div className="shell flex gap-7 overflow-x-auto [scrollbar-width:none]">
        {items.map((it) => (
          <a
            key={it.id}
            href={`#${it.id}`}
            aria-current={active === it.id ? "location" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 py-4 text-[13px] whitespace-nowrap transition-colors",
              active === it.id ? "border-vw-blue text-vw-blue" : "border-transparent text-ink-soft hover:text-vw-blue",
            )}
          >
            {it.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
