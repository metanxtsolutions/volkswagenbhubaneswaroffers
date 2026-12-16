import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { Arrow } from "@/components/ui/arrow";
import type { Location } from "@/db/schema";
import { BRAND } from "@/lib/brand";
import { telHref, whatsappHref } from "@/lib/format";
import { directionsUrl, fullAddress } from "@/lib/maps";
import { cn } from "@/lib/utils";

const KIND: Record<Location["type"], string> = {
  showroom: "Sales showroom",
  workshop: "Service centre",
  showroom_workshop: "Showroom and service centre",
};

/** One centre: what it is, where, how to reach it and when it is open, with directions and an enquiry link. */
export function LocationCard({ l, fallbackPhone, className }: { l: Location; fallbackPhone?: string; className?: string }) {
  const phone = l.phone || fallbackPhone || "";
  const workshop = l.type === "workshop";
  return (
    <article className={cn("flex h-full flex-col border border-hairline bg-white p-6 sm:p-8", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="kicker">{KIND[l.type]}</p>
        <span className="text-xs text-ink-faint">{l.city}</span>
      </div>
      <h3 className="h-title mt-4 text-vw-blue">
        <Link href={`/locations/${l.slug}`} className="transition-colors hover:text-vw-cyan-deep">
          {l.name}
        </Link>
      </h3>
      <ul className="mt-6 space-y-3.5 text-sm text-ink">
        <li className="flex gap-3">
          <MapPin className="mt-0.5 size-4 shrink-0 text-vw-cyan-deep" aria-hidden />
          <address className="not-italic">{l.addressLine ? fullAddress(l) : `${l.locality}, ${l.city}. Full address available on request`}</address>
        </li>
        {phone && (
          <li className="flex gap-3">
            <Phone className="mt-0.5 size-4 shrink-0 text-vw-cyan-deep" aria-hidden />
            <a href={telHref(phone)} className="text-vw-blue underline decoration-hairline underline-offset-4 hover:decoration-vw-cyan-deep">
              {phone}
            </a>
          </li>
        )}
        {l.whatsapp && (
          <li className="flex gap-3">
            <MessageCircle className="mt-0.5 size-4 shrink-0 text-vw-cyan-deep" aria-hidden />
            <a
              href={whatsappHref(l.whatsapp, `Hello ${BRAND.name}, I have a question for ${l.name}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-vw-blue underline decoration-hairline underline-offset-4 hover:decoration-vw-cyan-deep"
            >
              WhatsApp this {workshop ? "service centre" : "showroom"}
            </a>
          </li>
        )}
        {l.hours.length > 0 && (
          <li className="flex gap-3">
            <Clock className="mt-0.5 size-4 shrink-0 text-vw-cyan-deep" aria-hidden />
            <ul className="space-y-0.5">
              {l.hours.map((h) => (
                <li key={h.days}>
                  <span className="text-ink-soft">{h.days}:</span> {h.hours}
                </li>
              ))}
            </ul>
          </li>
        )}
      </ul>
      {l.facilities.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-1.5">
          {l.facilities.map((f) => (
            <li key={f} className="border border-hairline px-2.5 py-1 text-[11px] text-ink-soft">
              {f}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-7">
        <a href={directionsUrl(l)} target="_blank" rel="noopener noreferrer" className="arrow-link text-sm">
          Directions <Arrow />
        </a>
        <Link href={`/locations/${l.slug}#enquire`} className="arrow-link text-sm">
          {workshop ? "Book a service" : "Enquire"} <Arrow />
        </Link>
      </div>
    </article>
  );
}
