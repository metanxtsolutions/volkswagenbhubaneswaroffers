import Link from "next/link";
import type { VehicleSummary } from "@/lib/data/public";
import { formatLakh } from "@/lib/format";
import { cn } from "@/lib/utils";
import { VehicleImage } from "./vehicle-image";

export function PriceTag({ v, tone = "light", size = "md" }: { v: Pick<VehicleSummary, "startingPrice" | "priceLabel">; tone?: "light" | "dark"; size?: "md" | "lg" }) {
  if (!v.startingPrice) {
    return (
      <div>
        <p className={cn("text-[11px] font-semibold uppercase tracking-[0.14em]", tone === "dark" ? "text-white/50" : "text-muted")}>Price</p>
        <p className={cn("font-display font-bold", size === "lg" ? "text-xl" : "text-base", tone === "dark" ? "text-white" : "text-ink")}>On request</p>
      </div>
    );
  }
  return (
    <div>
      <p className={cn("text-[11px] font-semibold uppercase tracking-[0.14em]", tone === "dark" ? "text-white/50" : "text-muted")}>
        {v.priceLabel} <span className="normal-case tracking-normal">(ex-showroom)</span>
      </p>
      <p className={cn("font-display font-extrabold", size === "lg" ? "text-3xl" : "text-lg", tone === "dark" ? "text-white" : "text-ink")}>
        {formatLakh(v.startingPrice)}
        <sup className="ml-0.5 text-[0.55em] font-bold">*</sup>
      </p>
    </div>
  );
}

export function VehicleCard({ v, priority = false }: { v: VehicleSummary; priority?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
      <Link href={`/cars/${v.slug}`} className="relative block" aria-label={`${v.name}: view details`}>
        <VehicleImage
          vehicle={v}
          src={v.cardImage}
          fit="contain"
          alt={`${v.name} ${v.bodyType}`}
          priority={priority}
          sizes="(min-width: 1280px) 400px, (min-width: 768px) 50vw, 100vw"
          className="aspect-[4/3] w-full"
          artClassName="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute top-4 left-4 flex gap-2">
          {v.isNewLaunch && <span className="rounded-full bg-ink px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">New</span>}
          {v.isElectric && <span className="rounded-full bg-ev-strong px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white">EV</span>}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <p className="eyebrow text-muted">{v.bodyType}</p>
        <h3 className="mt-2 text-2xl font-extrabold">
          <Link href={`/cars/${v.slug}`} className="hover:text-tata">{v.name}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted">{v.shortDescription}</p>

        <ul className="mt-4 flex flex-wrap gap-1.5">
          {v.highlights.slice(0, 3).map((h) => (
            <li key={h} className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", v.isElectric ? "bg-ev-soft text-[#006b63]" : "bg-tata-soft text-tata")}>
              {h}
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-6">
          <div className="flex items-end justify-between gap-4 border-t border-line pt-5">
            <PriceTag v={v} />
            <Link href={`/cars/${v.slug}`} className="font-display text-[13px] font-bold text-tata hover:underline">
              View Details →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              href={`/test-drive?model=${v.slug}`}
              className="font-display inline-flex h-10 items-center justify-center rounded-full bg-tata text-[12px] font-bold text-white transition-colors hover:bg-[#1a468f]"
            >
              Book Test Drive
            </Link>
            <Link
              href={`/cars/${v.slug}#enquire`}
              className="font-display inline-flex h-10 items-center justify-center rounded-full border border-ink/15 text-[12px] font-bold text-ink transition-colors hover:border-ink/40"
            >
              {v.startingPrice ? "Enquire Now" : "Get Price"}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
