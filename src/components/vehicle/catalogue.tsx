"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import type { VehicleSummary } from "@/lib/data/public";
import { CATEGORY_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { VehicleCard } from "./vehicle-card";

type Band = { key: string; label: string; test: (p: number | null) => boolean };

/** Bands sized to the Volkswagen India range. Only bands that hold at least one model are offered. */
const PRICE_BANDS: Band[] = [
  { key: "u20", label: "Under Rs 20 Lakh", test: (p) => p !== null && p < 2000000 },
  { key: "20-50", label: "Rs 20 to 50 Lakh", test: (p) => p !== null && p >= 2000000 && p < 5000000 },
  { key: "50p", label: "Rs 50 Lakh and above", test: (p) => p !== null && p >= 5000000 },
  { key: "na", label: "Price on request", test: (p) => p === null },
];

type Filters = { category: string; transmission: string; price: string; seating: string };
const EMPTY: Filters = { category: "", transmission: "", price: "", seating: "" };

/** "5 or 7" → ["5", "7"]. */
function seatCounts(seating: string): string[] {
  return [...(seating.match(/\d+/g) ?? [])];
}

export function Catalogue({ vehicles, initialCategory = "" }: { vehicles: VehicleSummary[]; initialCategory?: string }) {
  const [f, setF] = useState<Filters>({ ...EMPTY, category: initialCategory });
  const sheet = useRef<HTMLDialogElement>(null);

  const groups = useMemo(() => {
    const uniq = (arr: string[]) => [...new Set(arr)];
    const seats = uniq(vehicles.flatMap((v) => seatCounts(v.seating))).sort((a, b) => Number(a) - Number(b));
    return [
      {
        key: "category" as const,
        title: "Category",
        options: Object.keys(CATEGORY_LABELS)
          .filter((c) => vehicles.some((v) => v.category === c))
          .map((c) => ({ value: c, label: CATEGORY_LABELS[c] })),
      },
      {
        key: "transmission" as const,
        title: "Transmission",
        options: uniq(vehicles.flatMap((v) => v.transmissions)).map((x) => ({ value: x, label: x })),
      },
      {
        key: "price" as const,
        title: "Price (ex-showroom)",
        options: PRICE_BANDS.filter((b) => vehicles.some((v) => b.test(v.startingPrice))).map((b) => ({ value: b.key, label: b.label })),
      },
      { key: "seating" as const, title: "Seating", options: seats.map((s) => ({ value: s, label: `${s} seats` })) },
    ].filter((g) => g.options.length > 1 || f[g.key]);
  }, [vehicles, f]);

  const results = vehicles.filter((v) => {
    if (f.category && v.category !== f.category) return false;
    if (f.transmission && !v.transmissions.includes(f.transmission)) return false;
    if (f.price && !PRICE_BANDS.find((b) => b.key === f.price)?.test(v.startingPrice)) return false;
    if (f.seating && !seatCounts(v.seating).includes(f.seating)) return false;
    return true;
  });

  const active = Object.values(f).filter(Boolean).length;
  const toggle = (k: keyof Filters, val: string) => setF((prev) => ({ ...prev, [k]: prev[k] === val ? "" : val }));

  const panel = (
    <div className="space-y-8">
      {groups.map((g) => (
        <fieldset key={g.key}>
          <legend className="kicker mb-3">{g.title}</legend>
          <div className="flex flex-wrap gap-2">
            {g.options.map((o) => {
              const on = f[g.key] === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(g.key, o.value)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-[13px] transition-colors",
                    on ? "border-vw-blue bg-vw-blue text-white" : "border-hairline bg-white text-ink hover:border-vw-blue",
                  )}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
      {active > 0 && (
        <button type="button" onClick={() => setF(EMPTY)} className="text-sm text-vw-blue underline decoration-vw-cyan-deep/40 underline-offset-4 hover:text-vw-cyan-deep">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[260px_1fr] lg:gap-14">
      <aside className="hidden lg:block" aria-label="Filters">
        <div className="sticky top-[calc(var(--header-h)+2rem)]">{panel}</div>
      </aside>

      <div>
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-hairline pb-4">
          <p className="text-sm text-ink-soft" aria-live="polite">
            Showing <strong className="font-semibold text-vw-blue">{results.length}</strong> of {vehicles.length} models
          </p>
          <button
            type="button"
            onClick={() => sheet.current?.showModal()}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-4 text-sm text-vw-blue transition-colors hover:border-vw-blue lg:hidden"
          >
            <SlidersHorizontal className="size-4" aria-hidden /> Filters{active ? ` (${active})` : ""}
          </button>
        </div>

        {results.length === 0 ? (
          <div className="border border-dashed border-hairline p-12 text-center">
            <p className="h-title text-vw-blue">No models match these filters</p>
            <button type="button" onClick={() => setF(EMPTY)} className={buttonClass("secondary", "md", "mt-6")}>
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {results.map((v, i) => (
              <li key={v.slug}>
                <VehicleCard v={v} priority={i < 2} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Phone filter sheet. A native dialog gives focus containment, Escape to close and an inert page behind. */}
      <dialog
        ref={sheet}
        aria-label="Filters"
        onClick={(e) => e.target === e.currentTarget && sheet.current?.close()}
        className="m-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto bg-white p-0 backdrop:bg-vw-blue-deep/60 lg:hidden"
      >
        <div className="shell py-6">
          <div className="mb-6 flex items-center justify-between">
            <p className="h-title text-vw-blue">Filters</p>
            <button
              type="button"
              onClick={() => sheet.current?.close()}
              aria-label="Close filters"
              className="grid size-10 place-items-center rounded-full border border-hairline text-vw-blue"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          {panel}
          <button type="button" onClick={() => sheet.current?.close()} className={buttonClass("primary", "lg", "mt-8 w-full")}>
            Show {results.length} {results.length === 1 ? "model" : "models"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
