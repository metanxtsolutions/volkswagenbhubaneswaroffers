import Image from "next/image";
import Link from "next/link";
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

export function OfferCard({ o }: { o: Offer }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)]">
      <Link href={`/offers/${o.slug}`} className="relative block aspect-[16/9] overflow-hidden studio-dark">
        {o.bannerImage ? (
          <Image src={o.bannerImage} alt={o.title} fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full flex-col justify-end p-6 text-white">
            <p className="eyebrow text-tata-bright">{OFFER_TYPE_LABELS[o.offerType]}</p>
            <p className="font-display mt-2 text-2xl font-extrabold">{o.title}</p>
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <p className="eyebrow text-tata">{OFFER_TYPE_LABELS[o.offerType]}</p>
        <h3 className="mt-2 text-xl font-extrabold"><Link href={`/offers/${o.slug}`} className="hover:text-tata">{o.title}</Link></h3>
        {o.subtitle && <p className="mt-2 text-sm leading-6 text-muted">{o.subtitle}</p>}
        <p className="mt-4 text-xs font-semibold text-ink/70">Valid till {formatDate(o.validTo)} · T&amp;C apply</p>
        <div className="mt-auto pt-6">
          <Link href={`/offers/${o.slug}#enquire`} className="font-display inline-flex h-10 w-full items-center justify-center rounded-full bg-tata text-[12px] font-bold text-white hover:bg-[#1a468f]">
            {o.ctaLabel || "Enquire Now"}
          </Link>
        </div>
      </div>
    </article>
  );
}
