import { Suspense } from "react";
import { FaqSection, RelatedLinks } from "@/components/content/landing";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { Kicker, PageHero, SectionHeader } from "@/components/ui/section";
import { getFormOptions, getSiteSettings } from "@/lib/data/public";
import { telHref } from "@/lib/format";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd, serviceJsonLd } from "@/lib/seo";
import { USED_CAR_FAQS } from "../faq/_content";

const DESCRIPTION =
  "Buy a Das WeltAuto certified pre-owned Volkswagen in Bhubaneswar, or sell your car to us. Inspected, history verified, with warranty and roadside assistance.";

export async function generateMetadata() {
  return buildMetadata({ path: "/used-cars", title: "Das WeltAuto Certified Pre-Owned Cars in Bhubaneswar | Volkswagen Bhubaneswar", description: DESCRIPTION });
}

const CERTIFICATION = [
  { title: "Inspected first", text: "Each car is inspected across mechanical, electrical, interior and body parameters, and anything outside specification is put right before it can carry the badge." },
  { title: "History verified", text: "The service record, ownership and odometer reading are checked rather than taken on trust." },
  { title: "Warranty and service", text: "Certified cars carry a warranty and roadside assistance, and are serviced through the same authorised network as a new Volkswagen." },
];

/**
 * The Das WeltAuto form lists model years from today's date, so it renders per request inside Suspense rather than
 * at build time. The placeholder keeps the card's height while it streams in.
 */
function FormPlaceholder() {
  return <div className="h-[30rem] bg-mist" aria-hidden />;
}

export default async function UsedCarsPage() {
  const [options, site] = await Promise.all([getFormOptions(), getSiteSettings()]);
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Das WeltAuto" }]}
        eyebrow="Das WeltAuto"
        title="Certified pre-owned Volkswagen cars"
        subtitle="Das WeltAuto is Volkswagen's certified pre-owned programme. Tell us the car and budget you have in mind, or sell us your current car, any brand."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#buy" size="lg">Find a pre-owned car</ButtonLink>
          <ButtonLink href="#sell" variant="outline-light" size="lg">Sell your car</ButtonLink>
        </div>
      </PageHero>

      <section className="shell band">
        <SectionHeader eyebrow="What certification means" title="Not just a sticker" subtitle="How a car earns the Das WeltAuto badge before it is sold." />
        <div className="grid gap-px border border-hairline bg-hairline md:grid-cols-3">
          {CERTIFICATION.map((c, i) => (
            <article key={c.title} className="bg-white p-7 sm:p-8">
              <p className="font-display text-sm font-light text-vw-cyan-deep">0{i + 1}</p>
              <h3 className="h-title mt-4 text-vw-blue">{c.title}</h3>
              <p className="mt-3 text-sm leading-6 text-ink-soft">{c.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="band bg-mist">
        <div className="shell">
          <SectionHeader
            eyebrow="Buy or sell"
            title="Tell us what you need"
            subtitle={
              <>
                Stock changes week to week, so we do not list it here. Our team will call with what is available, or to arrange an evaluation of your car.
                {site.salesPhone && (
                  <>
                    {" "}
                    Or call <a href={telHref(site.salesPhone)} className="text-vw-cyan-deep hover:underline">{site.salesPhone}</a>.
                  </>
                )}
              </>
            }
          />
          <div className="grid gap-6 lg:grid-cols-2">
            <div id="buy" className="scroll-mt-[calc(var(--header-h)+1rem)] border border-hairline bg-white p-6 sm:p-8">
              <Kicker>Buy</Kicker>
              <h2 className="h-title mt-4 text-vw-blue">Find a certified Volkswagen</h2>
              <p className="mt-2 mb-6 text-sm text-ink-soft">The model you are after and your budget.</p>
              <Suspense fallback={<FormPlaceholder />}>
                <LeadForm enquiryType="used_car" usedCarIntent="buy" formId="used-cars-buy" options={options} fields={["message"]} submitLabel="Send Enquiry" />
              </Suspense>
            </div>
            <div id="sell" className="scroll-mt-[calc(var(--header-h)+1rem)] border border-hairline bg-white p-6 sm:p-8">
              <Kicker>Sell</Kicker>
              <h2 className="h-title mt-4 text-vw-blue">Sell your car to us</h2>
              <p className="mt-2 mb-6 text-sm text-ink-soft">Any brand. Share the make, model and year and we will arrange an evaluation.</p>
              <Suspense fallback={<FormPlaceholder />}>
                <LeadForm enquiryType="used_car" usedCarIntent="sell" formId="used-cars-sell" options={options} fields={["registration", "message"]} submitLabel="Request a Valuation" />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      <FaqSection title="Pre-owned questions" faqs={USED_CAR_FAQS} />
      <RelatedLinks
        links={[
          { href: "/exchange", label: "Exchange for a new Volkswagen", text: "Put your current car's value towards a new one." },
          { href: "/finance", label: "Finance and EMI", text: "Work out a monthly instalment and get help with the loan." },
          { href: "/news/das-weltauto-certified-pre-owned", label: "How certification works", text: "What a car goes through before it carries the badge." },
        ]}
      />

      <JsonLd data={serviceJsonLd({ name: "Das WeltAuto certified pre-owned Volkswagen cars", serviceType: "Certified pre-owned car sales and purchase", path: "/used-cars", description: DESCRIPTION })} />
      <JsonLd data={faqJsonLd(USED_CAR_FAQS)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Das WeltAuto", path: "/used-cars" }])} />
    </>
  );
}
