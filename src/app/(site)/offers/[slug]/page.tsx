import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OFFER_TYPE_LABELS } from "@/components/content/offer-card";
import { LeadForm } from "@/components/forms/lead-form";
import { Breadcrumbs } from "@/components/ui/section";
import { getFormOptions, getLiveOffer, getLiveOffers, getVehicleSummaries } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { buildMetadata } from "@/lib/seo";

export const instant = false;

export async function generateStaticParams() {
  const offers = await getLiveOffers();
  return offers.length ? offers.map((o) => ({ slug: o.slug })) : [{ slug: "__none" }];
}

export async function generateMetadata({ params }: PageProps<"/offers/[slug]">) {
  const { slug } = await params;
  const o = await getLiveOffer(slug);
  if (!o) return { title: "Offer not available", robots: { index: false } };
  return buildMetadata({
    path: `/offers/${o.slug}`,
    title: o.seoTitle || `${o.title} | Volkswagen Offers in Bhubaneswar`,
    description: o.seoDescription || o.subtitle || o.description.slice(0, 160),
    image: o.bannerImage,
  });
}

export default async function OfferPage({ params }: PageProps<"/offers/[slug]">) {
  const { slug } = await params;
  const [o, options, vehicles] = await Promise.all([getLiveOffer(slug), getFormOptions(), getVehicleSummaries()]);
  if (!o) notFound();
  const eligible = vehicles.filter((v) => o.vehicleSlugs.includes(v.slug));

  return (
    <>
      <section className="stage-dark relative overflow-hidden pt-10 pb-14 text-white md:pt-14 md:pb-20">
        {o.bannerImage && (
          <>
            <Image src={o.bannerImage} alt={o.title} fill priority sizes="100vw" className="object-cover opacity-40" />
            <div className="absolute inset-0 bg-gradient-to-r from-vw-blue via-vw-blue/75 to-transparent" />
          </>
        )}
        <div className="shell relative">
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Offers", href: "/offers" }, { name: o.title }]} />
          <p className="kicker-light">{OFFER_TYPE_LABELS[o.offerType]}</p>
          <h1 className="h-display mt-5 max-w-3xl text-white">{o.title}</h1>
          {o.subtitle && <p className="mt-5 max-w-2xl text-lead font-light text-white/75">{o.subtitle}</p>}
          <p className="mt-6 inline-flex rounded-full border border-white/30 px-4 py-2 text-sm">
            Valid {formatDate(o.validFrom)} to {formatDate(o.validTo)}
          </p>
        </div>
      </section>
      <section className="shell band grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="h-title text-vw-blue">Offer details</h2>
          <p className="mt-4 text-[16px] leading-8 font-light whitespace-pre-line text-ink">{o.description}</p>
          {eligible.length > 0 && (
            <>
              <h3 className="mt-10 kicker">Eligible models</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {eligible.map((v) => (
                  <li key={v.slug}>
                    <Link href={`/cars/${v.slug}`} className="inline-flex rounded-full border border-hairline px-4 py-2 text-sm text-vw-blue transition-colors hover:border-vw-blue">{v.name}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {o.terms && (
            <details className="mt-10 border border-hairline bg-mist p-6" open>
              <summary className="cursor-pointer text-vw-blue">Terms & conditions</summary>
              <p className="mt-3 text-sm leading-6 whitespace-pre-line text-ink-soft">{o.terms}</p>
            </details>
          )}
        </div>
        <aside id="enquire" className="lg:col-span-5">
          <div className="sticky top-28 border border-hairline p-6 sm:p-8">
            <h2 className="h-title text-vw-blue">Claim this offer</h2>
            <p className="mt-2 mb-6 text-sm text-ink-soft">We will confirm eligibility and the exact benefit for your model.</p>
            <LeadForm
              enquiryType="offer"
              formId={`offer-${o.slug}`}
              offerSlug={o.slug}
              options={options}
              defaultVehicle={eligible.length === 1 ? eligible[0].slug : undefined}
              fields={["vehicle", "message"]}
              submitLabel={o.ctaLabel || "Enquire now"}
            />
          </div>
        </aside>
      </section>
    </>
  );
}
