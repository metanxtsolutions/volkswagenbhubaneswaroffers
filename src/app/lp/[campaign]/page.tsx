import { Check, MessageCircle, Phone, Tag } from "lucide-react";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/content/faq-list";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { buttonClass } from "@/components/ui/button";
import { Kicker, SectionHeader } from "@/components/ui/section";
import { PriceTag } from "@/components/vehicle/vehicle-card";
import { VehicleImage } from "@/components/vehicle/vehicle-image";
import { BRAND } from "@/lib/brand";
import { getFormOptions, getLiveOffers, getSiteSettings, getVehicle, getVehicleSummaries } from "@/lib/data/public";
import { formatDate, formatLakh, telHref, whatsappHref } from "@/lib/format";
import { rupees } from "@/lib/maps";
import { buildMetadata, faqJsonLd } from "@/lib/seo";
import { campaignBySlug, campaigns } from "../campaigns";

/** Blocking render: unknown campaigns return a real 404, known ones are prerendered. */
export const instant = false;

export function generateStaticParams() {
  return campaigns.map((c) => ({ campaign: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/lp/[campaign]">) {
  const { campaign: slug } = await params;
  const c = campaignBySlug(slug);
  if (!c) return { title: "Page not found", robots: { index: false } };
  // Paid landing pages stay out of the index so they never compete with the SEO pages for the same queries.
  return buildMetadata({ path: `/lp/${c.slug}`, title: c.metaTitle, description: c.metaDescription, noindex: true });
}

export default async function LandingPage({ params }: PageProps<"/lp/[campaign]">) {
  const { campaign: slug } = await params;
  const c = campaignBySlug(slug);
  if (!c) notFound();

  const [v, options, site, offers, all] = await Promise.all([
    c.vehicleSlug ? getVehicle(c.vehicleSlug) : Promise.resolve(null),
    getFormOptions(),
    getSiteSettings(),
    getLiveOffers(),
    getVehicleSummaries(),
  ]);
  const offer = offers.find((o) => (v ? o.vehicleSlugs.includes(v.slug) : true));
  const points = v ? v.highlights.slice(0, 4) : (c.points ?? []);
  const faqs = v ? [...v.faqs.slice(0, 2), ...c.faqs] : c.faqs;
  const formId = `lp-${c.slug}`;
  const waText = `Hello ${BRAND.name}, I am interested in ${v ? `the ${v.name}` : "Volkswagen offers"} (${c.slug}).`;

  const facts = v
    ? ([
        v.startingPrice ? { label: `${v.priceLabel || "Starting from"}, ex-showroom`, value: rupees(v.startingPrice) } : { label: "Ex-showroom price", value: "Request current price" },
        v.powertrains[0]?.power ? { label: "Power", value: v.powertrains[0].power } : null,
        v.safety.rating ? { label: "Safety", value: v.safety.rating } : v.safety.airbags ? { label: "Airbags", value: v.safety.airbags } : null,
        v.seatingOptions.length ? { label: "Seating", value: v.seatingOptions.join(" or ") } : v.seating ? { label: "Seating", value: v.seating } : null,
      ].filter(Boolean) as { label: string; value: string }[])
    : [
        { label: "Standard warranty", value: "4 years or 1,00,000 km" },
        { label: "Roadside assistance", value: "4 years" },
        { label: "Free services", value: "3" },
        { label: "Models on sale", value: String(all.length) },
      ];

  return (
    <>
      <p className="flex items-center justify-center gap-2 bg-vw-cyan px-4 py-2.5 text-center text-xs font-medium tracking-[0.08em] text-vw-blue uppercase">
        <Tag className="size-3.5 shrink-0" aria-hidden />
        {offer ? `${offer.title}, valid until ${formatDate(offer.validTo)}` : "Ask for this month's benefit on your variant"}
      </p>

      <section className="stage-dark text-white">
        <div className="shell grid gap-8 py-8 md:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(380px,0.85fr)] lg:gap-16 lg:py-16">
          <div className="lg:row-span-2">
            <h1 className="h-display text-white">{c.headline}</h1>
            <p className="mt-4 max-w-xl text-lead font-light text-white/75">{c.subheadline}</p>
            {v && (
              <div className="mt-6">
                <PriceTag v={v} tone="dark" />
              </div>
            )}
          </div>

          <div id="enquiry" className="scroll-mt-20 self-start border border-white/20 bg-white/[0.04] p-6 sm:p-8 lg:sticky lg:top-24 lg:row-span-3">
            <h2 className="h-title text-white">{c.formHeading}</h2>
            <p className="mt-2 mb-6 text-sm text-white/70">Leave your name and number. Our sales team calls you back with the details.</p>
            <LeadForm enquiryType={c.enquiryType} formId={formId} options={options} defaultVehicle={v?.slug} fields={c.fields} locationFilter="showroom" submitLabel={c.ctaLabel} tone="dark" />
          </div>

          <div className="lg:col-start-1">
            {points.length > 0 && (
              <ul className="grid border-y border-white/15">
                {points.map((p) => (
                  <li key={p} className="flex gap-3 border-b border-white/15 py-3.5 text-[15px] text-white/85 last:border-0">
                    <Check className="mt-1 size-4 shrink-0 text-vw-cyan" aria-hidden /> {p}
                  </li>
                ))}
              </ul>
            )}
            {v && (
              <VehicleImage
                vehicle={v}
                src={v.heroImage ?? v.cardImage}
                fit="contain"
                tone="dark"
                alt={`${v.name}, ${v.bodyType}`}
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="mt-8 aspect-[16/10] w-full"
              />
            )}
            <div className="mt-8 hidden flex-wrap gap-3 md:flex">
              {site.salesPhone && (
                <a href={telHref(site.salesPhone)} data-cta="lp_call" className={buttonClass("light", "lg")}>
                  Call {site.salesPhone}
                </a>
              )}
              {site.whatsappNumber && (
                <a href={whatsappHref(site.whatsappNumber, waText)} data-cta="lp_whatsapp" target="_blank" rel="noopener noreferrer" className={buttonClass("whatsapp", "lg")}>
                  WhatsApp us
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-hairline bg-mist">
        <dl className="shell grid grid-cols-2 lg:grid-cols-4">
          {facts.map((f, i) => (
            <div key={f.label} className={`py-7 text-center ${i % 2 ? "border-l border-hairline" : ""} ${i > 1 ? "border-t border-hairline lg:border-t-0" : ""} ${i > 0 ? "lg:border-l" : ""}`}>
              <dt className="text-xs text-ink-faint">{f.label}</dt>
              <dd className="mt-2 font-display text-xl font-light text-vw-blue">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {!v && all.length > 0 && (
        <section className="shell band">
          <SectionHeader eyebrow="The range" title="Choose your Volkswagen" />
          <ul className="grid gap-px border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-5">
            {all.map((m) => (
              <li key={m.slug} className="bg-white">
                <VehicleImage vehicle={m} src={m.cardImage} fit="contain" alt={m.name} sizes="(min-width: 1024px) 20vw, (min-width: 640px) 50vw, 100vw" className="aspect-[4/3] w-full" />
                <div className="p-5">
                  <p className="text-lg font-light text-vw-blue">{m.name}</p>
                  <p className="mt-1 text-sm text-ink-soft">{m.startingPrice ? `From ${formatLakh(m.startingPrice)}* ex-showroom` : "Request current price"}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-ink-faint">*Ex-showroom starting prices as published by {BRAND.oemCountryName}. On-road prices in Odisha vary by variant.</p>
        </section>
      )}

      {v?.isCbu && (
        <section className="shell band-tight">
          <div className="border border-hairline p-6 sm:p-8">
            <Kicker>Limited allocation</Kicker>
            <p className="mt-4 max-w-3xl text-lead font-light text-ink">
              The {v.shortName} is imported as a completely built unit, so India receives a limited number. Enquire early and we confirm availability and the waiting period on the call.
            </p>
          </div>
        </section>
      )}

      <section className="band bg-mist">
        <div className="shell">
          <SectionHeader eyebrow="Quick answers" title="Questions before you enquire" />
          <FaqList faqs={faqs} />
        </div>
      </section>

      {/* Sticky Call / WhatsApp / Get offer bar for mobile. Desktop keeps the call button in the header. */}
      <nav aria-label="Quick contact" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-3 border-t border-hairline bg-white md:hidden">
        {site.salesPhone && (
          <a href={telHref(site.salesPhone)} data-cta="lp_sticky_call" className="flex flex-col items-center gap-1 py-2.5 text-xs text-vw-blue">
            <Phone className="size-5" aria-hidden /> Call
          </a>
        )}
        {site.whatsappNumber && (
          <a href={whatsappHref(site.whatsappNumber, waText)} data-cta="lp_sticky_whatsapp" target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1 border-l border-hairline py-2.5 text-xs text-vw-blue">
            <MessageCircle className="size-5" aria-hidden /> WhatsApp
          </a>
        )}
        <a href="#enquiry" data-cta="lp_sticky_offer" className="flex flex-col items-center justify-center gap-1 bg-vw-blue py-2.5 text-xs text-white">
          <Tag className="size-5" aria-hidden /> {c.enquiryType === "test_drive" ? "Book" : "Get offer"}
        </a>
      </nav>

      <JsonLd data={faqJsonLd(faqs)} />
    </>
  );
}
