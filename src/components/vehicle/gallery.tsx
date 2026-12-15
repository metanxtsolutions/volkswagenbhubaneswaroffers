"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import type { ImageRef } from "@/db/schema";
import { cn } from "@/lib/utils";

export function Gallery({ exterior, interior, name }: { exterior: ImageRef[]; interior: ImageRef[]; name: string }) {
  const tabs = [
    { key: "exterior", label: "Exterior", items: exterior },
    { key: "interior", label: "Interior", items: interior },
  ].filter((t) => t.items.length);
  const [tab, setTab] = useState(tabs[0]?.key ?? "exterior");
  const [lightbox, setLightbox] = useState<number | null>(null);
  const items = tabs.find((t) => t.key === tab)?.items ?? [];

  const step = useCallback(
    (d: number) => setLightbox((i) => (i === null ? null : (i + d + items.length) % items.length)),
    [items.length],
  );

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, step]);

  return (
    <div>
      <div role="tablist" aria-label={`${name} gallery`} className="mb-6 inline-flex rounded-full bg-mist p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn("font-display rounded-full px-5 py-2 text-[13px] font-bold transition-colors", tab === t.key ? "bg-white text-ink shadow-sm" : "text-muted")}
          >
            {t.label} <span className="text-muted">({t.items.length})</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2">
        {items.slice(0, 5).map((img, i) => (
          <button
            key={img.src}
            type="button"
            onClick={() => setLightbox(i)}
            className={cn("group relative overflow-hidden rounded-2xl bg-mist", i === 0 ? "col-span-2 row-span-2 aspect-[4/3] md:aspect-auto" : "aspect-[4/3]")}
          >
            <Image src={img.src} alt={img.alt || `${name} ${tab}`} fill sizes={i === 0 ? "(min-width: 1320px) 660px, (min-width: 768px) 50vw, 100vw" : "(min-width: 1320px) 330px, (min-width: 768px) 25vw, 50vw"} quality={85} className="object-cover transition-transform duration-500 group-hover:scale-105" />
            {i === 4 && items.length > 5 && (
              <span className="font-display absolute inset-0 grid place-items-center bg-ink/60 text-lg font-bold text-white">+{items.length - 5} more</span>
            )}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {lightbox !== null && items[lightbox] && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Image viewer"
            className="fixed inset-0 z-[70] grid place-items-center bg-ink/95 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button type="button" aria-label="Close" onClick={() => setLightbox(null)} className="absolute top-5 right-5 grid size-11 place-items-center rounded-full bg-white/10 text-white">
              <X className="size-5" />
            </button>
            <button type="button" aria-label="Previous" onClick={() => step(-1)} className="absolute left-4 grid size-11 place-items-center rounded-full bg-white/10 text-white">
              <ChevronLeft className="size-5" />
            </button>
            <div className="relative aspect-[16/10] w-full max-w-6xl">
              <Image src={items[lightbox].src} alt={items[lightbox].alt || name} fill sizes="(min-width: 1152px) 1152px, 100vw" quality={90} className="object-contain" />
            </div>
            <button type="button" aria-label="Next" onClick={() => step(1)} className="absolute right-4 grid size-11 place-items-center rounded-full bg-white/10 text-white">
              <ChevronRight className="size-5" />
            </button>
            <p className="absolute bottom-6 text-sm text-white/70">{items[lightbox].alt}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
