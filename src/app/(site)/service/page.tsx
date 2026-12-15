import { Check, Cog, Megaphone, Headset, PackageCheck, Phone, Wrench } from "lucide-react";
import { FaqSection, RelatedLinks } from "@/components/content/landing";
import { LocationCard } from "@/components/content/location-card";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/section";
import { getFormOptions, getLocations, getSiteSettings } from "@/lib/data/public";
import { telHref, whatsappHref } from "@/lib/format";
import { serviceFaqs } from "@/lib/faqs";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd, serviceJsonLd } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/service",
    title: "TATA Car Service Centre in Kolkata | OSL Future",
    description:
      "Book a TATA car service at OSL Future workshops in Arupota, Barrackpore, Baidyabati and Arambagh: periodic maintenance, repairs and genuine parts.",
  });
}

const SERVICES = [
  { id: "periodic", icon: Cog, title: "Periodic maintenance", text: "Scheduled services as per your TATA owner's manual: oil and filter changes, inspections and the checks your warranty needs." },
  { id: "repairs", icon: Wrench, title: "General repairs", text: "Diagnosis and repair of mechanical and electrical issues by our service team." },
  { id: "parts", icon: PackageCheck, title: "Genuine TATA parts", text: "Genuine parts and accessories, fitted to TATA Motors' specifications." },
  { id: "campaigns", icon: Megaphone, title: "Service campaigns", text: "TATA Motors service campaigns and checks. Share your registration number and we'll check if any apply to your car." },
  { id: "support", icon: Headset, title: "Customer support", text: "Questions about a service visit, an estimate or an invoice? Our service team will help." },
];

export default async function ServicePage() {
  const [options, locations, site] = await Promise.all([getFormOptions(), getLocations(), getSiteSettings()]);
  const workshops = locations.filter((l) => l.type !== "showroom");
  const faqs = serviceFaqs(site, workshops);
  const serviceWhatsapp = site.serviceWhatsappNumber || site.whatsappNumber;
  return (
    <>
      {/* The booking form sits in the opening section: beside the heading on desktop, straight after it on phones. */}
      <section className="studio-dark relative overflow-hidden pt-28 pb-14 text-white sm:pt-36 sm:pb-20">
        <div className="container-x relative z-[1] grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6 lg:pt-4">
            <p className="eyebrow mb-4 text-tata-bright">Service & after-sales</p>
            <h1 className="h-display">Care for your TATA, the right way</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-white/70 sm:text-lg">
              Book periodic maintenance and repairs at our workshops in Arupota, Barrackpore, Baidyabati and Arambagh, with genuine TATA parts.
            </p>
            {/* On phones the sticky bar already offers call and WhatsApp, so these start at desktop width. */}
            <div className="mt-8 hidden flex-wrap gap-3 lg:flex">
              {site.servicePhone && (
                <ButtonLink href={telHref(site.servicePhone)} variant="outline-light" size="lg">
                  <Phone className="size-4" aria-hidden /> Call service: {site.servicePhone}
                </ButtonLink>
              )}
              {serviceWhatsapp && (
                <ButtonLink href={whatsappHref(serviceWhatsapp, "Hello OSL Future, I'd like to book a service for my TATA car.")} variant="whatsapp" size="lg">
                  WhatsApp service
                </ButtonLink>
              )}
            </div>
            <ul className="mt-8 hidden space-y-3 text-sm text-white/75 lg:block">
              {["Genuine TATA parts, fitted to TATA Motors' specifications", "Our service advisor calls to confirm your slot", "An estimate before the work, where possible"].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <Check className="size-4 shrink-0 text-tata-bright" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div id="book" className="rounded-[var(--radius-card)] border border-white/10 bg-white/[0.04] p-5 sm:p-8 lg:col-span-6">
            <h2 className="text-2xl font-extrabold">Book a service</h2>
            <p className="mt-2 text-sm leading-6 text-white/65">Tell us about your car and the work needed. Our service advisor will call to confirm the slot.</p>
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

      <section className="container-x py-16 sm:py-24">
        <SectionHeader eyebrow="What we do" title="Service & after-sales" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <article id={s.id} key={s.id} className="rounded-[var(--radius-card)] border border-line p-7">
              <s.icon className="size-7 text-tata" aria-hidden />
              <h3 className="mt-4 text-xl font-extrabold">{s.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{s.text}</p>
            </article>
          ))}
        </div>
      </section>

      {workshops.length > 0 && (
        <section className="container-x py-16 sm:py-24">
          <SectionHeader eyebrow="Our workshops" title="Service centres" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {workshops.map((l) => (
              <LocationCard key={l.slug} l={l} fallbackPhone={site.servicePhone} />
            ))}
          </div>
        </section>
      )}
      <FaqSection title="Service questions" faqs={faqs} />
      <RelatedLinks
        links={[
          { href: "/insurance", label: "Car insurance & renewal", text: "Renewal quotes, and help with the claim after an accident." },
          { href: "/accessories", label: "Genuine accessories", text: "Accessories made for your model, fitted at our workshops." },
          { href: "/faq#service", label: "More service FAQs", text: "Answers on booking, parts, campaigns and repairs." },
        ]}
      />
      <JsonLd
        data={serviceJsonLd({
          name: "TATA car service and repairs",
          serviceType: "Car servicing and repair",
          path: "/service",
          description: "Periodic maintenance, repairs and genuine TATA parts at OSL Future's TATA workshops.",
        })}
      />
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Service", path: "/service" }])} />
    </>
  );
}
