"use client";

import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { VehicleSummary } from "@/lib/data/public";
import { CATEGORY_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { VehicleCard } from "./vehicle-card";

const PRICE_BANDS = [
  { key: "u7", label: "Under ₹7 lakh", test: (p: number | null) => p !== null && p < 700000 },
  { key: "7-12", label: "₹7–12 lakh", test: (p: number | null) => p !== null && p >= 700000 && p < 1200000 },
  { key: "12-20", label: "₹12–20 lakh", test: (p: number | null) => p !== null && p >= 1200000 && p < 2000000 },
  { key: "20p", label: "₹20 lakh+", test: (p: number | null) => p !== null && p >= 2000000 },
  { key: "na", label: "Price on request", test: (p: number | null) => p === null },
];

type Filters = { category: string; fuel: string; transmission: string; price: string; body: string };
const EMPTY: Filters = { category: "", fuel: "", transmission: "", price: "", body: "" };

function bodyGroup(bodyType: string) {
  const b = bodyType.toLowerCase();
  if (b.includes("coupé") || b.includes("coupe")) return "SUV Coupé";
  if (b.includes("suv")) return "SUV";
  if (b.includes("hatch")) return "Hatchback";
  if (b.includes("sedan")) return "Sedan";
  return bodyType;
}

export function Catalogue({ vehicles, initialCategory = "" }: { vehicles: VehicleSummary[]; initialCategory?: string }) {
  const [f, setF] = useState<Filters>({ ...EMPTY, category: initialCategory });
  const [open, setOpen] = useState(false);

  const facets = useMemo(() => {
    const uniq = (arr: string[]) => [...new Set(arr)].sort();
    return {
      category: Object.keys(CATEGORY_LABELS).filter((c) => vehicles.some((v) => v.category === c)),
      fuel: uniq(vehicles.flatMap((v) => v.fuelTypes)),
      transmission: uniq(vehicles.flatMap((v) => v.transmissions)),
      body: uniq(vehicles.map((v) => bodyGroup(v.bodyType))),
    };
  }, [vehicles]);

  const results = vehicles.filter((v) => {
    if (f.category && v.category !== f.category) return false;
    if (f.fuel && !v.fuelTypes.includes(f.fuel)) return false;
    if (f.transmission && !v.transmissions.includes(f.transmission)) return false;
    if (f.body && bodyGroup(v.bodyType) !== f.body) return false;
    if (f.price && !PRICE_BANDS.find((b) => b.key === f.price)?.test(v.startingPrice)) return false;
    return true;
  });

  const active = Object.values(f).filter(Boolean).length;
  const set = (k: keyof Filters, val: string) => setF((prev) => ({ ...prev, [k]: prev[k] === val ? "" : val }));

  const groups: { key: keyof Filters; title: string; options: { value: string; label: string }[] }[] = [
    { key: "category", title: "Category", options: facets.category.map((c) => ({ value: c, label: CATEGORY_LABELS[c] })) },
    { key: "fuel", title: "Fuel type", options: facets.fuel.map((x) => ({ value: x, label: x })) },
    { key: "transmission", title: "Transmission", options: facets.transmission.map((x) => ({ value: x, label: x })) },
    { key: "price", title: "Price range", options: PRICE_BANDS.map((b) => ({ value: b.key, label: b.label })) },
    { key: "body", title: "Body type", options: facets.body.map((x) => ({ value: x, label: x })) },
  ];

  const panel = (
    <div className="space-y-7">
      {groups.map((g) => (
        <fieldset key={g.key}>
          <legend className="eyebrow mb-3 text-ink">{g.title}</legend>
          <div className="flex flex-wrap gap-2">
            {g.options.map((o) => {
              const on = f[g.key] === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set(g.key, o.value)}
                  className={cn(
                    "rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors",
                    on ? "border-tata bg-tata text-white" : "border-line bg-white text-ink/80 hover:border-ink/30",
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
        <button type="button" onClick={() => setF(EMPTY)} className="text-sm font-semibold text-tata hover:underline">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
      <aside className="hidden lg:block">
        <div className="sticky top-28">{panel}</div>
      </aside>

      <div>
        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="text-sm text-muted" aria-live="polite">
            Showing <strong className="text-ink">{results.length}</strong> of {vehicles.length} models
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold lg:hidden"
          >
            <SlidersHorizontal className="size-4" aria-hidden /> Filters{active ? ` (${active})` : ""}
          </button>
        </div>

        {results.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-dashed border-line p-12 text-center">
            <p className="font-display text-xl font-bold">No models match these filters</p>
            <button type="button" onClick={() => setF(EMPTY)} className="mt-4 text-sm font-semibold text-tata hover:underline">
              Clear filters
            </button>
          </div>
        ) : (
          <motion.ul layout className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {results.map((v, i) => (
                <motion.li
                  key={v.slug}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25 }}
                >
                  <VehicleCard v={v} priority={i < 3} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[60] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" aria-label="Close filters" className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-6"
            >
              <div className="mb-6 flex items-center justify-between">
                <p className="font-display text-xl font-extrabold">Filters</p>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid size-9 place-items-center rounded-full bg-mist">
                  <X className="size-4" />
                </button>
              </div>
              {panel}
              <button type="button" onClick={() => setOpen(false)} className="font-display mt-8 h-12 w-full rounded-full bg-tata font-bold text-white">
                Show {results.length} models
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
