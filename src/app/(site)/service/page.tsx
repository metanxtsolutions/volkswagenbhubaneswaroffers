import { Phone } from "lucide-react";
import Link from "next/link";
import { FaqSection, RelatedLinks } from "@/components/content/landing";
import { LocationCard } from "@/components/content/location-card";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { Arrow } from "@/components/ui/arrow";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs, SectionHeader } from "@/components/ui/section";
import { getFormOptions, getLocations, getSiteSettings } from "@/lib/data/public";
import { telHref, whatsappHref } from "@/lib/format";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd, serviceJsonLd } from "@/lib/seo";
import { SERVICE_WHATSAPP_MESSAGE } from "@/lib/service-pages";
import { siteUrl } from "@/lib/utils";
import { serviceFaqs, VW_PACKAGE } from "../faq/_content";
import { SERVICE_CONTENT_UPDATED } from "./_components/service-subpage";

const DESCRIPTION =
  "Book a Volkswagen service at our authorised Bhanpur service centre on NH 16, Bhubaneswar: periodic maintenance, repairs, genuine parts, Service Value Package and roadside assistance.";

export async function generateMetadata() {
  return buildMetadata({ path: "/service", title: "Volkswagen Service Centre in Bhubaneswar | Volkswagen Bhubaneswar", description: DESCRIPTION });
}

/** What the workshop does. Only services the dealership has confirmed; body and paint stays out until it is. */
const SERVICES = [
  { id: "periodic", title: "Periodic maintenance", text: "Scheduled services as per your owner's manual, including the three free services on a new Volkswagen.", href: "/service/periodic-maintenance" },
  { id: "repairs", title: "General repairs", text: "Diagnosis and repair of mechanical and electrical issues by Volkswagen trained technicians." },
  { id: "parts", title: "Genuine Volkswagen parts", text: "Genuine parts and accessories, fitted to Volkswagen's specifications.", href: "/accessories" },
  { id: "svp", title: "Service Value Package", text: "Prepay the periodic maintenance in your owner's manual at today's prices.", href: "/service/service-value-package" },
  { id: "roadside", title: "Roadside assistance", text: "Volkswagen Assistance, 24x7 across India, with towing to an authorised workshop when needed.", href: "/service/roadside-assistance" },
];

const PACKAGE = [
  { label: "Standard warranty", value: "4 years", note: "or 1,00,000 km, whichever comes first" },
  { label: "Free services", value: String(VW_PACKAGE.freeServices), note: "on every new Volkswagen" },
  { label: "Roadside assistance", value: "4 years", note: "24x7 across India" },
  { label: "Extended warranty", value: "4ever Care", note: "bought before the standard warranty ends" },
];

export default async function ServicePage() {
  const [options, locations, site] = await Promise.all([getFormOptions(), getLocations(), getSiteSettings()]);
  const workshops = locations.filter((l) => l.type !== "showroom");
  const faqs = serviceFaqs(site, workshops);
  const serviceWhatsapp = site.serviceWhatsappNumber || site.whatsappNumber;
  const centre = workshops[0];
  return (
    <>
      {/* The booking form sits in the opening section: beside the heading on desktop, straight after it on phones. */}
      <section className="stage-dark relative overflow-hidden text-white">
        <div className="shell relative grid gap-10 pt-10 pb-14 md:pt-14 md:pb-20 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Service" }]} />
            <p className="kicker-light mt-8">Service and after-sales</p>
            <h1 className="h-display mt-5">Your Volkswagen, looked after properly</h1>
            <p className="mt-6 max-w-xl text-lead font-light text-white/75">
              Volkswagen trained technicians and genuine parts at our authorised service centre{centre ? ` on NH 16 at ${centre.locality || "Bhanpur"}` : ""}. Book periodic maintenance or a repair below.
            </p>
            {/* On phones the sticky bar already offers call and WhatsApp, so these start at desktop width. */}
            <div className="mt-9 hidden flex-wrap gap-3 lg:flex">
              {site.servicePhone && (
                <ButtonLink href={telHref(site.servicePhone)} variant="outline-light" size="lg">
                  <Phone className="size-4" aria-hidden /> Call service: {site.servicePhone}
                </ButtonLink>
              )}
              {serviceWhatsapp && (
                <ButtonLink href={whatsappHref(serviceWhatsapp, SERVICE_WHATSAPP_MESSAGE)} variant="whatsapp" size="lg">
                  WhatsApp service
                </ButtonLink>
              )}
            </div>
          </div>
          <div id="book" className="scroll-mt-[calc(var(--header-h)+1rem)] border border-white/15 bg-white/[0.04] p-5 sm:p-8 lg:col-span-6">
            <h2 className="h-title text-white">Book a service</h2>
            <p className="mt-2 text-sm leading-6 text-white/70">Tell us about your car and the work needed. Our service advisor will call to confirm the slot.</p>
            <LeadForm
              enquiryType="service"
              formId="service-page"
              options={options}
              fields={["vehicle", "location", "registration", "serviceType", "date", "message"]}
              locationFilter="workshop"
              submitLabel="Book Service"
              tone="dark"
              className="mt-6"
            />
          </div>
        </div>
      </section>

      <section aria-label="The Volkswagen ownership package" className="bg-vw-blue text-white">
        <div className="shell">
          <dl className="grid grid-cols-2 gap-px bg-white/15 lg:grid-cols-4">
            {PACKAGE.map((p) => (
              <div key={p.label} className="bg-vw-blue py-7 pr-4 pl-4 first:pl-0 odd:pl-0 sm:py-9 lg:odd:pl-6 lg:first:pl-0">
                <dt className="text-[11px] tracking-[0.14em] text-white/60 uppercase">{p.label}</dt>
                <dd className="mt-3 font-display text-2xl font-extralight sm:text-3xl">{p.value}</dd>
                <dd className="mt-2 text-sm text-white/65">{p.note}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="shell band">
        <SectionHeader eyebrow="What we do" title="Service and after-sales" subtitle="From the first free service to repairs years later, at one authorised workshop." />
        <div className="grid gap-px border border-hairline bg-hairline md:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <article id={s.id} key={s.id} className="flex flex-col bg-white p-7 sm:p-8">
              <h3 className="h-title text-vw-blue">{s.title}</h3>
              <p className="mt-3 text-sm leading-6 text-ink-soft">{s.text}</p>
              {s.href && (
                <Link href={s.href} className="arrow-link mt-auto pt-5 text-sm text-vw-cyan-deep">
                  Learn more <Arrow />
                </Link>
              )}
            </article>
          ))}
          <article id="mobile-service" className="flex flex-col bg-white p-7 sm:p-8">
            <h3 className="h-title text-vw-blue">Mobile Service Unit</h3>
            <p className="mt-3 text-sm leading-6 text-ink-soft">
              Volkswagen&apos;s Mobile Service Unit brings routine jobs to your home or office where it operates. Ask our service team whether it covers your area.
            </p>
          </article>
        </div>
      </section>

      {workshops.length > 0 && (
        <section className="band bg-mist">
          <div className="shell">
            <SectionHeader eyebrow="Where to find us" title={workshops.length === 1 ? "Our service centre" : "Our service centres"} />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {workshops.map((l) => (
                <LocationCard key={l.slug} l={l} fallbackPhone={site.servicePhone} />
              ))}
            </div>
          </div>
        </section>
      )}
      <FaqSection title="Service questions" faqs={faqs} />
      <RelatedLinks
        links={[
          { href: "/insurance", label: "Car insurance and renewal", text: "Renewal quotes, and help with the claim after an accident." },
          { href: "/accessories", label: "Genuine accessories", text: "Accessories made for your model, fitted at our workshop." },
          { href: "/faq#warranty", label: "Warranty questions", text: "The standard package, 4ever Care and roadside assistance." },
        ]}
      />
      <JsonLd
        data={{
          ...serviceJsonLd({
            name: "Volkswagen car service and repairs",
            serviceType: "Car servicing and repair",
            path: "/service",
            description: DESCRIPTION,
            dateModified: SERVICE_CONTENT_UPDATED,
          }),
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Volkswagen service and after-sales",
            itemListElement: SERVICES.map((s) => ({
              "@type": "Offer",
              itemOffered: { "@type": "Service", name: s.title, description: s.text, ...(s.href?.startsWith("/service/") ? { url: siteUrl(s.href) } : {}) },
            })),
          },
        }}
      />
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Service", path: "/service" }])} />
    </>
  );
}
