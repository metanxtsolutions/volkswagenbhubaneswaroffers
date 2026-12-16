import Link from "next/link";
import { Arrow } from "@/components/ui/arrow";
import type { VehicleSummary } from "@/lib/data/public";
import { formatLakh } from "@/lib/format";
import { cn } from "@/lib/utils";
import { VehicleImage } from "./vehicle-image";

/**
 * Price line. A price is only shown when it has a recorded official source (the data layer drops unverified ones);
 * otherwise it says "Request current price" rather than guessing.
 */
export function PriceTag({
  v,
  tone = "light",
  size = "md",
  className,
}: {
  v: Pick<VehicleSummary, "startingPrice" | "priceLabel">;
  tone?: "light" | "dark";
  size?: "md" | "lg";
  className?: string;
}) {
  const dark = tone === "dark";
  const label = cn("text-xs", dark ? "text-white/65" : "text-ink-faint");
  const value = cn("font-display font-light tracking-tight", size === "lg" ? "text-3xl sm:text-4xl" : "text-xl", dark ? "text-white" : "text-vw-blue");
  if (!v.startingPrice) {
    return (
      <div className={className}>
        <p className={label}>Ex-showroom price</p>
        <p className={cn(value, "mt-1")}>Request current price</p>
      </div>
    );
  }
  return (
    <div className={className}>
      <p className={label}>
        {v.priceLabel || "Starting from"} <span className="whitespace-nowrap">(ex-showroom)</span>
      </p>
      <p className={cn(value, "mt-1")}>
        {formatLakh(v.startingPrice)}
        <sup className="ml-0.5 text-[0.5em]">*</sup>
      </p>
    </div>
  );
}

/** Compact facts for the card's spec strip: fuel, gearboxes and seats, from the vehicle record. */
function specStrip(v: Pick<VehicleSummary, "fuelTypes" | "transmissions" | "seating">) {
  return [
    v.fuelTypes.length ? { label: "Fuel", value: v.fuelTypes.join(" / ") } : null,
    v.transmissions.length ? { label: "Gearbox", value: v.transmissions.join(" / ") } : null,
    v.seating ? { label: "Seats", value: v.seating } : null,
  ].filter(Boolean) as { label: string; value: string }[];
}

/**
 * Flat OEM style card: hairline edge, 4:3 studio stage behind the vehicle, no shadow. Hover moves the car, not the
 * card. The stage keeps a fixed aspect ratio so the grid never shifts as images load.
 */
export function VehicleCard({ v, priority = false }: { v: VehicleSummary; priority?: boolean }) {
  const specs = specStrip(v);
  return (
    <article className="group flex h-full flex-col border border-hairline bg-white transition-colors duration-300 hover:border-vw-blue/30">
      <Link href={`/cars/${v.slug}`} className="relative block" aria-label={`${v.name}: explore`} tabIndex={-1}>
        <VehicleImage
          vehicle={v}
          src={v.cardImage}
          fit="contain"
          alt={`${v.name}, ${v.bodyType}`}
          priority={priority}
          sizes="(min-width: 1280px) 420px, (min-width: 768px) 50vw, 100vw"
          className="aspect-[4/3] w-full"
          artClassName="transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
        />
        {v.isNewLaunch && (
          <span className="absolute top-5 left-5 bg-vw-blue px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-white uppercase">New</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-6 lg:p-7">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-ink-faint uppercase">{v.bodyType}</p>
        <h3 className="h-title mt-2 text-vw-blue">
          <Link href={`/cars/${v.slug}`} className="transition-colors hover:text-vw-cyan-deep">
            {v.name}
          </Link>
        </h3>
        {(v.tagline || v.shortDescription) && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-soft">{v.shortDescription || v.tagline}</p>}

        {specs.length > 0 && (
          <dl className="mt-6 grid grid-cols-3 border-y border-hairline">
            {specs.map((s, i) => (
              <div key={s.label} className={cn("py-3.5", i > 0 && "border-l border-hairline pl-3")}>
                <dt className="text-[11px] text-ink-faint">{s.label}</dt>
                <dd className="mt-0.5 text-[13px] leading-snug text-ink">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-auto pt-6">
          <PriceTag v={v} />
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href={`/cars/${v.slug}`} className="arrow-link text-sm">
              Explore <Arrow />
            </Link>
            <Link href={`/test-drive?model=${v.slug}`} className="arrow-link text-sm">
              Test drive <Arrow />
            </Link>
            {!v.startingPrice && (
              <Link href={`/cars/${v.slug}#enquire`} className="arrow-link text-sm">
                Get price <Arrow />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
