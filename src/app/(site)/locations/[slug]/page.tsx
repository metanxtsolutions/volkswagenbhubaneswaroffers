import { ArrowRight, Clock, Mail, MapPin, Navigation, Phone, Star } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/content/faq-list";
import { LocationCard } from "@/components/content/location-card";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs, SectionHeader } from "@/components/ui/section";
import { getFormOptions, getLocation, getLocations, getSiteSettings, getVehicleSummaries } from "@/lib/data/public";
import { formatLakh, telHref, whatsappHref } from "@/lib/format";
import { areaName, locationFaqs, nearbyLocations } from "@/lib/local";
import { directionsUrl, embedUrl, fullAddress, LOCATION_TYPE_LABELS } from "@/lib/maps";
import { markdownToHtml } from "@/lib/markdown";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd, locationJsonLd } from "@/lib/seo";

export const instant = false;

export async function generateStaticParams() {
  const all = await getLocations();
  return all.length ? all.map((l) => ({ slug: l.slug })) : [{ slug: "__none" }];
}

export async function generateMetadata({ params }: PageProps<"/locations/[slug]">) {
  const { slug } = await params;
  const l = await getLocation(slug);
  if (!l) return { title: "Location not found", robots: { index: false } };
  return buildMetadata({
    path: `/locations/${l.slug}`,
    title: l.seoTitle || `${l.name} | Volkswagen Bhubaneswar`,
    description: l.seoDescription || l.description,
    image: l.image,
  });
}

/** Service links shown on workshop pages, so owners find the related after-sales pages. */
const WORKSHOP_LINKS = [
  { href: "/service", label: "Service and repairs" },
  { href: "/service/periodic-maintenance", label: "Periodic maintenance" },
  { href: "/service/service-value-package", label: "Service Value Package" },
  { href: "/service/roadside-assistance", label: "Roadside assistance" },
  { href: "/insurance", label: "Car insurance and renewal" },
  { href: "/accessories", label: "Genuine accessories" },
  { href: "/faq#service", label: "Service FAQs" },
];

export default async function LocationPage({ params }: PageProps<"/locations/[slug]">) {
  const { slug } = await params;
  const [l, options, site, all, vehicles] = await Promise.all([getLocation(slug), getFormOptions(), getSiteSettings(), getLocations(), getVehicleSummaries()]);
  if (!l) notFound();
  const workshop = l.type === "workshop";
  const area = areaName(l);
  const phone = l.phone || (workshop ? site.servicePhone : site.salesPhone);
  const whatsapp = l.whatsapp || (workshop && site.serviceWhatsappNumber) || site.whatsappNumber;
  const faqs = locationFaqs(l, phone);
  const nearby = nearbyLocations(l, all);
  const models = vehicles;

  return (
    <>
      <section className="stage-dark relative overflow-hidden text-white">
        <div className="shell relative pt-10 pb-14 md:pt-14 md:pb-20">
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Locations", href: "/locations" }, { name: l.name }]} />
          <p className="kicker-light mt-8">{LOCATION_TYPE_LABELS[l.type]} · {l.city}</p>
          <h1 className="h-display mt-5 max-w-4xl">{l.name}</h1>
          <p className="mt-6 max-w-2xl text-lead font-light text-white/75">{l.description}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href={directionsUrl(l)} variant="light"><Navigation className="size-4" aria-hidden /> Get Directions</ButtonLink>
            {phone && <ButtonLink href={telHref(phone)} variant="outline-light"><Phone className="size-4" aria-hidden /> Call {phone}</ButtonLink>}
            {whatsapp && <ButtonLink href={whatsappHref(whatsapp, workshop ? `Hello Volkswagen Bhubaneswar, I'd like to book a service at ${l.name}.` : `Hello Volkswagen Bhubaneswar (${l.name}), I have an enquiry.`)} variant="whatsapp">WhatsApp</ButtonLink>}
            {l.reviewUrl && (
              <ButtonLink href={l.reviewUrl} variant="outline-light"><Star className="size-4" aria-hidden /> Google reviews</ButtonLink>
            )}
          </div>
        </div>
      </section>

      <section className="shell band grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="space-y-10 lg:col-span-7">
          <div className="overflow-hidden border border-hairline">
            <iframe title={`Map: ${l.name}`} src={embedUrl(l)} className="h-[380px] w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
          <dl className="grid gap-6 sm:grid-cols-2">
            <div className="bg-mist p-6">
              <dt className="flex items-center gap-2 font-display text-vw-blue"><MapPin className="size-4 text-vw-cyan-deep" aria-hidden /> Address</dt>
              <dd className="mt-2 text-sm leading-6 text-ink-soft">{l.addressLine ? fullAddress(l) : `${l.locality}, ${l.city}. Call or enquire for the full address.`}</dd>
            </div>
            <div className="bg-mist p-6">
              <dt className="flex items-center gap-2 font-display text-vw-blue"><Clock className="size-4 text-vw-cyan-deep" aria-hidden /> Opening hours</dt>
              <dd className="mt-2 text-sm leading-6 text-ink-soft">
                {l.hours.length ? l.hours.map((h) => <div key={h.days}>{h.days}: {h.hours}</div>) : "Please call or enquire for current timings."}
              </dd>
            </div>
            {phone && (
              <div className="bg-mist p-6">
                <dt className="flex items-center gap-2 font-display text-vw-blue"><Phone className="size-4 text-vw-cyan-deep" aria-hidden /> Phone</dt>
                <dd className="mt-2 text-sm"><a href={telHref(phone)} className="text-vw-blue hover:underline">{phone}</a></dd>
              </div>
            )}
            {l.email && (
              <div className="bg-mist p-6">
                <dt className="flex items-center gap-2 font-display text-vw-blue"><Mail className="size-4 text-vw-cyan-deep" aria-hidden /> Email</dt>
                <dd className="mt-2 text-sm"><a href={`mailto:${l.email}`} className="text-vw-blue hover:underline">{l.email}</a></dd>
              </div>
            )}
          </dl>

          {l.localInfo && <div className="prose-vw [&>h2:first-child]:mt-0" dangerouslySetInnerHTML={{ __html: markdownToHtml(l.localInfo) }} />}

          {l.facilities.length > 0 && (
            <div>
              <h2 className="h-title text-vw-blue">Available facilities</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {l.facilities.map((f) => (
                  <li key={f} className="bg-vw-tint px-4 py-2 text-sm text-vw-blue">{f}</li>
                ))}
              </ul>
            </div>
          )}

          {l.areasServed.length > 0 && (
            <div>
              <h2 className="h-title text-vw-blue">Areas served from {area}</h2>
              <p className="mt-2 text-sm text-ink-soft">Volkswagen {workshop ? "owners" : "buyers"} from these neighbourhoods visit this {workshop ? "workshop" : "showroom"}.</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {l.areasServed.map((a) => (
                  <li key={a} className="border border-hairline px-4 py-2 text-sm text-ink-soft">{a}</li>
                ))}
              </ul>
            </div>
          )}

          {workshop ? (
            <div>
              <h2 className="h-title text-vw-blue">After-sales at {site.brandName}</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {WORKSHOP_LINKS.map((s) => (
                  <li key={s.href}>
                    <Link href={s.href} className="flex items-center justify-between border border-hairline px-4 py-3 text-sm text-vw-blue transition-colors hover:border-vw-cyan-deep hover:text-vw-cyan-deep">
                      {s.label} <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            models.length > 0 && (
              <div>
                <h2 className="h-title text-vw-blue">Volkswagen cars to explore at {area}</h2>
                <p className="mt-2 text-sm text-ink-soft">Prices are ex-showroom starting prices. Ask us for the on-road price in your area, or book a test drive at this showroom.</p>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {models.map((v) => (
                    <li key={v.slug}>
                      <Link href={`/cars/${v.slug}`} className="flex items-center justify-between gap-3 border border-hairline px-4 py-3 text-sm transition-colors hover:border-vw-cyan-deep">
                        <span className="text-vw-blue">{v.name}</span>
                        <span className="text-ink-soft">{v.startingPrice ? `from ${formatLakh(v.startingPrice)}*` : v.bodyType}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-vw-cyan-deep">
                  <Link href={`/test-drive?location=${l.slug}`} className="hover:underline">Book a test drive here →</Link>
                  <Link href="/finance" className="hover:underline">Estimate your EMI →</Link>
                  <Link href="/exchange" className="hover:underline">Exchange your car →</Link>
                </div>
              </div>
            )
          )}
        </div>
        <aside id="enquire" className="lg:col-span-5">
          <div className="sticky top-[calc(var(--header-h)+1.5rem)] border border-hairline p-6 sm:p-8">
            <h2 className="h-title text-vw-blue">{workshop ? "Book a service here" : "Enquire at this showroom"}</h2>
            <p className="mt-1 mb-6 text-sm text-ink-soft">We&apos;ll call you back to confirm.</p>
            <LeadForm
              enquiryType={workshop ? "service" : "vehicle_enquiry"}
              formId={`loc-${l.slug}`}
              options={options}
              defaultLocation={l.slug}
              fields={workshop ? ["vehicle", "location", "registration", "serviceType", "date"] : ["vehicle", "location", "message"]}
              locationFilter={workshop ? "workshop" : undefined}
              submitLabel={workshop ? "Book Service" : "Send Enquiry"}
            />
          </div>
        </aside>
      </section>

      <section id="faqs" className="shell pb-16 sm:pb-24">
        <SectionHeader eyebrow="FAQs" title={`${l.name}: common questions`} />
        <FaqList faqs={faqs} />
      </section>

      {nearby.length > 0 && (
        <section className="band bg-mist">
          <div className="shell">
            <SectionHeader eyebrow="Nearby" title={nearby.length === 1 ? "Our other centre" : "Our other centres"} action={<ButtonLink href="/locations" variant="secondary">All locations</ButtonLink>} />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {nearby.map((o) => (
                <LocationCard key={o.slug} l={o} fallbackPhone={o.type === "workshop" ? site.servicePhone : site.salesPhone} />
              ))}
            </div>
          </div>
        </section>
      )}

      <JsonLd data={{ "@context": "https://schema.org", ...locationJsonLd(l) }} />
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Locations", path: "/locations" }, { name: l.name, path: `/locations/${l.slug}` }])} />
    </>
  );
}
