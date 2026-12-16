import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/ui/arrow";
import type { Offer } from "@/db/schema";
import { formatDate } from "@/lib/format";

export const OFFER_TYPE_LABELS: Record<Offer["offerType"], string> = {
  dealership: "Dealership offer",
  exchange: "Exchange benefit",
  finance: "Finance scheme",
  corporate: "Corporate offer",
  festival: "Festive campaign",
  limited: "Limited period",
};

/** Offer card. Only published, verified, in-date offers reach it; validity is always shown. */
export function OfferCard({ o }: { o: Offer }) {
  return (
    <article className="group flex h-full flex-col border border-hairline bg-white transition-colors duration-300 hover:border-vw-blue/30">
      <Link href={`/offers/${o.slug}`} className="relative block aspect-[16/9] overflow-hidden" tabIndex={-1} aria-hidden>
        {o.bannerImage ? (
          <Image
            src={o.bannerImage}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, 100vw"
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
          />
        ) : (
          <div className="stage-dark flex h-full flex-col justify-end p-6 text-white">
            <p className="kicker-light">{OFFER_TYPE_LABELS[o.offerType]}</p>
            <p className="font-display mt-2 text-2xl leading-tight font-extralight tracking-tight">{o.title}</p>
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-6 lg:p-7">
        <p className="kicker">{OFFER_TYPE_LABELS[o.offerType]}</p>
        <h3 className="h-title mt-3 text-vw-blue">
          <Link href={`/offers/${o.slug}`} className="transition-colors hover:text-vw-cyan-deep">
            {o.title}
          </Link>
        </h3>
        {o.subtitle && <p className="mt-3 text-sm leading-relaxed text-ink-soft">{o.subtitle}</p>}
        <p className="mt-5 border-t border-hairline pt-4 text-xs text-ink-faint">Valid till {formatDate(o.validTo)}. T&amp;C apply.</p>
        <div className="mt-auto pt-5">
          <Link href={`/offers/${o.slug}#enquire`} className="arrow-link text-sm">
            {o.ctaLabel || "Enquire now"} <Arrow />
          </Link>
        </div>
      </div>
    </article>
  );
}
