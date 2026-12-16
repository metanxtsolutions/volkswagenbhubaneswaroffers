"use client";

import Link from "next/link";
import { useState } from "react";
import { Arrow } from "@/components/ui/arrow";
import type { Vehicle } from "@/db/schema";
import { COMPARE_FIELDS } from "@/lib/compare";
import { VehicleImage } from "./vehicle-image";

export type CompareRow = Pick<Vehicle, "slug" | "name" | "silhouette" | "accentColor" | "isElectric" | "cardImage"> & {
  values: Record<string, string>;
};

const PRICE_FIELD = "Price (ex-showroom)";

/** Up to three models side by side. Rows only appear when at least one chosen model has a value. */
export function Compare({ rows, initial }: { rows: CompareRow[]; initial: string[] }) {
  // Ignore slugs that are not in the range; with none left, start from the first two models.
  const valid = initial.filter((s) => rows.some((r) => r.slug === s));
  const [picked, setPicked] = useState<string[]>(valid.length ? valid.slice(0, 3) : rows.slice(0, 2).map((r) => r.slug));
  const chosen = picked.map((s) => rows.find((r) => r.slug === s)).filter(Boolean) as CompareRow[];
  const fields = COMPARE_FIELDS.filter((f) => chosen.some((c) => c.values[f]));
  const show = (field: string, value: string | undefined) => (field === PRICE_FIELD && (!value || value === "On request") ? "Request current price" : value || "-");

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => {
          const r = rows.find((x) => x.slug === picked[i]);
          return (
            <div key={i} className="border border-hairline p-5">
              <label htmlFor={`cmp-${i}`} className="kicker">
                Model {i + 1}
              </label>
              <select
                id={`cmp-${i}`}
                value={picked[i] ?? ""}
                onChange={(e) => {
                  const next = [...picked];
                  next[i] = e.target.value;
                  setPicked(next.filter((x, n) => x || n < next.length - 1));
                }}
                className="mt-3 h-12 w-full rounded-none border border-hairline bg-white px-3 text-[15px] text-vw-blue"
              >
                <option value="">Select a model</option>
                {rows.map((x) => (
                  <option key={x.slug} value={x.slug} disabled={picked.includes(x.slug) && picked[i] !== x.slug}>
                    {x.name}
                  </option>
                ))}
              </select>
              {r ? (
                <VehicleImage vehicle={r} src={r.cardImage} fit="contain" alt={r.name} className="mt-4 aspect-[16/10]" sizes="(min-width: 768px) 30vw, 90vw" />
              ) : (
                <div className="mt-4 grid aspect-[16/10] place-items-center bg-mist text-sm text-ink-faint">Add a model to compare</div>
              )}
            </div>
          );
        })}
      </div>

      {chosen.length > 0 && (
        <div className="mt-10 overflow-x-auto border border-hairline">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="sr-only">Specifications of the selected models</caption>
            <thead>
              <tr className="bg-mist">
                <th scope="col" className="w-48 px-5 py-4 text-left text-[11px] font-semibold tracking-[0.16em] text-ink-faint uppercase">
                  Specification
                </th>
                {chosen.map((c) => (
                  <th key={c.slug} scope="col" className="px-5 py-4 text-left">
                    <Link href={`/cars/${c.slug}`} className="font-display text-lg font-light text-vw-blue transition-colors hover:text-vw-cyan-deep">
                      {c.name}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map((f) => (
                <tr key={f} className="border-t border-hairline">
                  <th scope="row" className="px-5 py-4 text-left font-normal text-ink-soft">
                    {f}
                  </th>
                  {chosen.map((c) => (
                    <td key={c.slug} className="px-5 py-4 text-ink">
                      {show(f, c.values[f])}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-hairline">
                <td />
                {chosen.map((c) => (
                  <td key={c.slug} className="px-5 py-5">
                    <Link href={`/test-drive?model=${c.slug}`} className="arrow-link">
                      Test drive <Arrow />
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
