import { Car, RefreshCw, Wrench } from "lucide-react";
import { EnquiryBand, FaqSection, RelatedLinks } from "@/components/content/landing";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero, SectionHeader } from "@/components/ui/section";
import { getFormOptions, getSiteSettings } from "@/lib/data/public";
import { telHref } from "@/lib/format";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd, serviceJsonLd } from "@/lib/seo";
import { INSURANCE_FAQS } from "../faq/_content";

const DESCRIPTION =
  "Insure your new Volkswagen at delivery or renew your car insurance with Volkswagen Bhubaneswar. Request a renewal quote and get help after an accident.";

const COVER = [
  { icon: Car, title: "New car insurance", text: "Insurance is part of your new Volkswagen's on-road price, so your car is covered from the day you drive it home. Ask us to explain the policy and add-ons in your quote." },
  { icon: RefreshCw, title: "Renewal", text: "Share your registration number and current policy and we will call with a renewal quote. Renewing before the policy ends keeps your No Claim Bonus." },
  { icon: Wrench, title: "After an accident", text: "Tell your insurer first, then call our Bhanpur service team for advice on the next step for your car." },
];

export async function generateMetadata() {
  return buildMetadata({ path: "/insurance", title: "Volkswagen Car Insurance & Renewal in Bhubaneswar | Volkswagen Bhubaneswar", description: DESCRIPTION });
}

export default async function InsurancePage() {
  const [options, site] = await Promise.all([getFormOptions(), getSiteSettings()]);
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Insurance" }]}
        eyebrow="Insurance"
        title="Car insurance and renewal"
        subtitle="Cover for your new Volkswagen at delivery, renewal quotes for the car you already own, and help from our service centre when you need to make a claim."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#insurance-enquiry" size="lg">Get a renewal quote</ButtonLink>
          {site.servicePhone && <ButtonLink href={telHref(site.servicePhone)} variant="outline-light" size="lg">Call service: {site.servicePhone}</ButtonLink>}
        </div>
      </PageHero>

      <section className="shell band">
        <SectionHeader eyebrow="How we help" title="Insurance, start to claim" />
        <div className="grid gap-6 md:grid-cols-3">
          {COVER.map((c) => (
            <article key={c.title} className="border border-hairline p-7">
              <c.icon className="size-7 text-vw-cyan-deep" aria-hidden />
              <h3 className="h-title mt-4 text-vw-blue">{c.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{c.text}</p>
            </article>
          ))}
        </div>
      </section>

      <EnquiryBand
        id="insurance-enquiry"
        eyebrow="Renewal quote"
        title="Renew your car insurance"
        text="Give us your registration number and the date your current policy ends. We will call with a quote and explain the add-ons that suit your car."
        form={{
          enquiryType: "insurance",
          formId: "insurance-page",
          options,
          fields: ["vehicle", "registration", "email", "message"],
          openMessage: true,
          messagePlaceholder: "Current insurer and policy end date, or details of a claim",
          submitLabel: "Request a Quote",
        }}
      />

      <FaqSection title="Car insurance questions" faqs={INSURANCE_FAQS} />
      <RelatedLinks
        links={[
          { href: "/service", label: "Book a service", text: "Periodic maintenance and repairs at our Bhanpur service centre." },
          { href: "/accessories", label: "Genuine accessories", text: "Protection and comfort accessories for your Volkswagen." },
          { href: "/locations", label: "Find us", text: "Addresses, hours and directions for our showroom and service centre." },
        ]}
      />

      <JsonLd data={serviceJsonLd({ name: "Volkswagen car insurance and renewal", serviceType: "Car insurance assistance", path: "/insurance", description: DESCRIPTION })} />
      <JsonLd data={faqJsonLd(INSURANCE_FAQS)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Insurance", path: "/insurance" }])} />
    </>
  );
}
