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
    title: l.seoTitle || `${l.name} | OSL Future`,
    description: l.seoDescription || l.description,
    image: l.image,
  });
}

/** Service links shown on workshop pages, so owners find the related after-sales pages. */
const WORKSHOP_LINKS = [
  { href: "/service", label: "Service & repairs" },
  { href: "/insurance", label: "Car insurance & renewal" },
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
      <section className="studio-dark pt-28 pb-14 text-white">
        <div className="container-x">
          <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Locations", href: "/locations" }, { name: l.name }]} />
          <p className="eyebrow text-tata-bright">{LOCATION_TYPE_LABELS[l.type]} · {l.city}</p>
          <h1 className="h-display mt-4">{l.name}</h1>
          <p className="mt-4 max-w-2xl text-white/70">{l.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={directionsUrl(l)} variant="light"><Navigation className="size-4" aria-hidden /> Get Directions</ButtonLink>
            {phone && <ButtonLink href={telHref(phone)} variant="outline-light"><Phone className="size-4" aria-hidden /> Call {phone}</ButtonLink>}
            {whatsapp && <ButtonLink href={whatsappHref(whatsapp, `Hello OSL Future (${l.name}), I have an enquiry.`)} variant="whatsapp">WhatsApp</ButtonLink>}
            {l.reviewUrl && (
              <ButtonLink href={l.reviewUrl} variant="outline-light"><Star className="size-4" aria-hidden /> Google reviews</ButtonLink>
            )}
          </div>
        </div>
      </section>

      <section className="container-x grid gap-10 py-14 sm:py-20 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-line">
            <iframe title={`Map: ${l.name}`} src={embedUrl(l)} className="h-[380px] w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
          <dl className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl bg-mist p-6">
              <dt className="flex items-center gap-2 font-display font-bold"><MapPin className="size-4 text-tata" aria-hidden /> Address</dt>
              <dd className="mt-2 text-sm leading-6 text-ink/80">{l.addressLine ? fullAddress(l) : `${l.locality}, ${l.city}. Call or enquire for the full address.`}</dd>
            </div>
            <div className="rounded-2xl bg-mist p-6">
              <dt className="flex items-center gap-2 font-display font-bold"><Clock className="size-4 text-tata" aria-hidden /> Opening hours</dt>
              <dd className="mt-2 text-sm leading-6 text-ink/80">
                {l.hours.length ? l.hours.map((h) => <div key={h.days}>{h.days}: {h.hours}</div>) : "Please call or enquire for current timings."}
              </dd>
            </div>
            {phone && (
              <div className="rounded-2xl bg-mist p-6">
                <dt className="flex items-center gap-2 font-display font-bold"><Phone className="size-4 text-tata" aria-hidden /> Phone</dt>
                <dd className="mt-2 text-sm"><a href={telHref(phone)} className="font-semibold hover:underline">{phone}</a></dd>
              </div>
            )}
            {l.email && (
              <div className="rounded-2xl bg-mist p-6">
                <dt className="flex items-center gap-2 font-display font-bold"><Mail className="size-4 text-tata" aria-hidden /> Email</dt>
                <dd className="mt-2 text-sm"><a href={`mailto:${l.email}`} className="font-semibold hover:underline">{l.email}</a></dd>
              </div>
            )}
          </dl>

          {l.localInfo && <div className="prose-osl [&>h2:first-child]:mt-0" dangerouslySetInnerHTML={{ __html: markdownToHtml(l.localInfo) }} />}

          {l.facilities.length > 0 && (
            <div>
              <h2 className="text-2xl font-extrabold">Available facilities</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {l.facilities.map((f) => (
                  <li key={f} className="rounded-full bg-tata-soft px-4 py-2 text-sm font-semibold text-tata">{f}</li>
                ))}
              </ul>
            </div>
          )}

          {l.areasServed.length > 0 && (
            <div>
              <h2 className="text-2xl font-extrabold">Areas served from {area}</h2>
              <p className="mt-2 text-sm text-muted">TATA {workshop ? "owners" : "buyers"} from these neighbourhoods visit this {workshop ? "workshop" : "showroom"}.</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {l.areasServed.map((a) => (
                  <li key={a} className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink/80">{a}</li>
                ))}
              </ul>
            </div>
          )}

          {workshop ? (
            <div>
              <h2 className="text-2xl font-extrabold">After-sales at OSL Future</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {WORKSHOP_LINKS.map((s) => (
                  <li key={s.href}>
                    <Link href={s.href} className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-sm font-semibold hover:border-tata hover:text-tata">
                      {s.label} <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            models.length > 0 && (
              <div>
                <h2 className="text-2xl font-extrabold">TATA cars to explore at {area}</h2>
                <p className="mt-2 text-sm text-muted">Prices are ex-showroom starting prices. Ask us for the on-road price in your area, or book a test drive at this showroom.</p>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {models.map((v) => (
                    <li key={v.slug}>
                      <Link href={`/cars/${v.slug}`} className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm hover:border-tata">
                        <span className="font-semibold">{v.name}</span>
                        <span className="text-muted">{v.startingPrice ? `from ${formatLakh(v.startingPrice)}*` : v.bodyType}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-tata">
                  <Link href={`/test-drive?location=${l.slug}`} className="hover:underline">Book a test drive here →</Link>
                  <Link href="/finance" className="hover:underline">Estimate your EMI →</Link>
                  <Link href="/exchange" className="hover:underline">Exchange your car →</Link>
                </div>
              </div>
            )
          )}
        </div>
        <aside id="enquire" className="lg:col-span-5">
          <div className="sticky top-28 rounded-[var(--radius-card)] border border-line p-6 shadow-[var(--shadow-card)] sm:p-8">
            <h2 className="text-2xl font-extrabold">{workshop ? "Book a service here" : "Enquire at this showroom"}</h2>
            <p className="mt-1 mb-6 text-sm text-muted">We&apos;ll call you back to confirm.</p>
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

      <section id="faqs" className="container-x pb-16 sm:pb-20">
        <SectionHeader eyebrow="FAQs" title={`${l.name}: common questions`} />
        <FaqList faqs={faqs} />
      </section>

      {nearby.length > 0 && (
        <section className="bg-mist py-16 sm:py-20">
          <div className="container-x">
            <SectionHeader eyebrow="Nearby" title="Other OSL Future centres" action={<ButtonLink href="/locations" variant="secondary">All locations</ButtonLink>} />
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
