"use client";

import Link from "next/link";
import { useState } from "react";
import type { Vehicle } from "@/db/schema";
import { COMPARE_FIELDS } from "@/lib/compare";
import { VehicleImage } from "./vehicle-image";

export type CompareRow = Pick<Vehicle, "slug" | "name" | "silhouette" | "accentColor" | "isElectric" | "cardImage"> & {
  values: Record<string, string>;
};

export function Compare({ rows, initial }: { rows: CompareRow[]; initial: string[] }) {
  const [picked, setPicked] = useState<string[]>(initial);
  const chosen = picked.map((s) => rows.find((r) => r.slug === s)).filter(Boolean) as CompareRow[];
  const fields = COMPARE_FIELDS.filter((f) => chosen.some((c) => c.values[f]));

  return (
    <div>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-[var(--radius-card)] border border-line p-5">
            <label htmlFor={`cmp-${i}`} className="eyebrow text-muted">Vehicle {i + 1}</label>
            <select
              id={`cmp-${i}`}
              value={picked[i] ?? ""}
              onChange={(e) => {
                const next = [...picked];
                next[i] = e.target.value;
                setPicked(next.filter((x, n) => x || n < next.length - 1));
              }}
              className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-3 font-display font-bold"
            >
              <option value="">Select a model</option>
              {rows.map((r) => (
                <option key={r.slug} value={r.slug} disabled={picked.includes(r.slug) && picked[i] !== r.slug}>
                  {r.name}
                </option>
              ))}
            </select>
            {picked[i] && (() => {
              const r = rows.find((x) => x.slug === picked[i]);
              return r ? (
                <VehicleImage vehicle={r} src={r.cardImage} fit="contain" alt={r.name} className="mt-4 aspect-[16/10] rounded-2xl" sizes="(min-width: 768px) 30vw, 90vw" />
              ) : null;
            })()}
          </div>
        ))}
      </div>

      {chosen.length > 0 && (
        <div className="mt-10 overflow-x-auto rounded-[var(--radius-card)] border border-line">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="bg-mist">
                <th scope="col" className="w-48 px-5 py-4 text-left font-display text-[12px] tracking-wide text-muted uppercase">Specification</th>
                {chosen.map((c) => (
                  <th key={c.slug} scope="col" className="px-5 py-4 text-left font-display text-base font-extrabold">
                    <Link href={`/cars/${c.slug}`} className="hover:text-tata">{c.name}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map((f) => (
                <tr key={f} className="border-t border-line">
                  <th scope="row" className="px-5 py-4 text-left font-normal text-muted">{f}</th>
                  {chosen.map((c) => (
                    <td key={c.slug} className="px-5 py-4 font-medium">{c.values[f] || "–"}</td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-line">
                <td />
                {chosen.map((c) => (
                  <td key={c.slug} className="px-5 py-5">
                    <Link href={`/test-drive?model=${c.slug}`} className="font-display inline-flex h-10 items-center rounded-full bg-tata px-5 text-[12px] font-bold text-white">Test drive</Link>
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
