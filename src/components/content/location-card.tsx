import { Clock, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import Link from "next/link";
import type { Location } from "@/db/schema";
import { telHref, whatsappHref } from "@/lib/format";
import { directionsUrl, fullAddress, LOCATION_TYPE_LABELS } from "@/lib/maps";
import { cn } from "@/lib/utils";

export function LocationCard({ l, fallbackPhone, className }: { l: Location; fallbackPhone?: string; className?: string }) {
  const phone = l.phone || fallbackPhone || "";
  return (
    <article className={cn("flex h-full flex-col rounded-[var(--radius-card)] border border-line bg-white p-6 shadow-[var(--shadow-card)] sm:p-7", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className={cn("rounded-full px-3 py-1 text-[10px] font-bold tracking-[0.14em] uppercase", l.type === "workshop" ? "bg-mist text-ink" : "bg-tata-soft text-tata")}>
          {LOCATION_TYPE_LABELS[l.type]}
        </span>
        <span className="text-xs text-muted">{l.city}</span>
      </div>
      <h3 className="mt-4 text-2xl font-extrabold">
        <Link href={`/locations/${l.slug}`} className="hover:text-tata">{l.name}</Link>
      </h3>
      <ul className="mt-5 space-y-3 text-sm text-ink/80">
        <li className="flex gap-3">
          <MapPin className="mt-0.5 size-4 shrink-0 text-tata" aria-hidden />
          <span>{l.addressLine ? fullAddress(l) : `${l.locality}, ${l.city}. Full address available on request`}</span>
        </li>
        {phone && (
          <li className="flex gap-3">
            <Phone className="mt-0.5 size-4 shrink-0 text-tata" aria-hidden />
            <a href={telHref(phone)} className="font-semibold hover:underline">{phone}</a>
          </li>
        )}
        {l.whatsapp && (
          <li className="flex gap-3">
            <MessageCircle className="mt-0.5 size-4 shrink-0 text-whatsapp" aria-hidden />
            <a href={whatsappHref(l.whatsapp, `Hello OSL Future, I have a question for ${l.name}.`)} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">
              WhatsApp this {l.type === "workshop" ? "workshop" : "showroom"}
            </a>
          </li>
        )}
        {l.hours.length > 0 && (
          <li className="flex gap-3">
            <Clock className="mt-0.5 size-4 shrink-0 text-tata" aria-hidden />
            <span>{l.hours.map((h) => `${h.days}: ${h.hours}`).join(" · ")}</span>
          </li>
        )}
      </ul>
      {l.facilities.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-1.5">
          {l.facilities.map((f) => (
            <li key={f} className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-semibold text-ink/70">{f}</li>
          ))}
        </ul>
      )}
      <div className="mt-auto grid grid-cols-2 gap-2 pt-6">
        <a
          href={directionsUrl(l)}
          target="_blank"
          rel="noopener noreferrer"
          className="font-display inline-flex h-10 items-center justify-center gap-2 rounded-full border border-ink/15 text-[12px] font-bold hover:border-ink/40"
        >
          <Navigation className="size-3.5" aria-hidden /> Directions
        </a>
        <Link
          href={`/locations/${l.slug}#enquire`}
          className="font-display inline-flex h-10 items-center justify-center rounded-full bg-tata text-[12px] font-bold text-white hover:bg-[#1a468f]"
        >
          Enquire Now
        </Link>
      </div>
    </article>
  );
}
