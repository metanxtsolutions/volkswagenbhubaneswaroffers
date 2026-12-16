"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ImageRef } from "@/db/schema";
import { cn } from "@/lib/utils";

/** Exterior and interior photography with a full-screen viewer. Tiles keep fixed aspect ratios. */
export function Gallery({ exterior, interior, name }: { exterior: ImageRef[]; interior: ImageRef[]; name: string }) {
  const tabs = [
    { key: "exterior", label: "Exterior", items: exterior },
    { key: "interior", label: "Interior", items: interior },
  ].filter((t) => t.items.length);
  const [tab, setTab] = useState(tabs[0]?.key ?? "exterior");
  const [index, setIndex] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);
  const items = tabs.find((t) => t.key === tab)?.items ?? [];

  const step = useCallback((d: number) => setIndex((i) => (i + d + items.length) % items.length), [items.length]);

  useEffect(() => {
    const el = viewer.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (!el.open) return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step]);

  const open = (i: number) => {
    setIndex(i);
    viewer.current?.showModal();
  };
  const current = items[index];

  return (
    <div>
      {tabs.length > 1 && (
        <div role="tablist" aria-label={`${name} gallery`} className="mb-8 flex gap-8 border-b border-hairline">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "-mb-px border-b-2 pb-3 text-sm transition-colors",
                tab === t.key ? "border-vw-blue text-vw-blue" : "border-transparent text-ink-soft hover:text-vw-blue",
              )}
            >
              {t.label} <span className="text-ink-faint">({t.items.length})</span>
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2">
        {items.slice(0, 5).map((img, i) => (
          <button
            key={img.src}
            type="button"
            onClick={() => open(i)}
            aria-label={`View ${img.alt || `${name} ${tab} image ${i + 1}`}`}
            className={cn("group relative overflow-hidden bg-mist", i === 0 ? "col-span-2 row-span-2 aspect-[4/3] md:aspect-auto" : "aspect-[4/3]")}
          >
            <Image
              src={img.src}
              alt={img.alt || `${name} ${tab}`}
              fill
              sizes={i === 0 ? "(min-width: 1408px) 680px, (min-width: 768px) 50vw, 100vw" : "(min-width: 1408px) 340px, (min-width: 768px) 25vw, 50vw"}
              quality={85}
              className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
            />
            {i === 4 && items.length > 5 && (
              <span className="font-display absolute inset-0 grid place-items-center bg-vw-blue/70 text-lg font-light text-white">+{items.length - 5} more</span>
            )}
          </button>
        ))}
      </div>

      <dialog
        ref={viewer}
        aria-label={`${name} image viewer`}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-vw-blue-deep p-0 text-white backdrop:bg-vw-blue-deep"
      >
        <div className="relative grid h-full place-items-center p-4 sm:p-16">
          {current && (
            <div className="relative aspect-[16/10] w-full max-w-6xl">
              <Image src={current.src} alt={current.alt || name} fill sizes="(min-width: 1152px) 1152px, 100vw" quality={90} className="object-contain" />
            </div>
          )}
          <button
            type="button"
            aria-label="Close viewer"
            onClick={() => viewer.current?.close()}
            className="absolute top-5 right-5 grid size-11 place-items-center rounded-full border border-white/30 text-white transition-colors hover:bg-white hover:text-vw-blue"
          >
            <X className="size-5" aria-hidden />
          </button>
          {items.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => step(-1)}
                className="absolute left-4 grid size-11 place-items-center rounded-full border border-white/30 text-white transition-colors hover:bg-white hover:text-vw-blue"
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => step(1)}
                className="absolute right-4 grid size-11 place-items-center rounded-full border border-white/30 text-white transition-colors hover:bg-white hover:text-vw-blue"
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </>
          )}
          {current && (
            <p className="absolute bottom-6 px-16 text-center text-sm text-white/75" aria-live="polite">
              {current.alt} <span className="text-white/50">({index + 1} of {items.length})</span>
            </p>
          )}
        </div>
      </dialog>
    </div>
  );
}
