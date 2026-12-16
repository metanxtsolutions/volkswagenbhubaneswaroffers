import { Checklists, EnquiryBand, FaqSection, RelatedLinks, Steps } from "@/components/content/landing";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero } from "@/components/ui/section";
import { getFormOptions, getSiteSettings } from "@/lib/data/public";
import { telHref } from "@/lib/format";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd, serviceJsonLd } from "@/lib/seo";
import { EXCHANGE_FAQS } from "../faq/_content";

const DESCRIPTION =
  "Exchange your current car for a new Volkswagen at Volkswagen Bhubaneswar. Get it evaluated at our Pahal showroom and put its value towards your new car's price.";

export async function generateMetadata() {
  return buildMetadata({ path: "/exchange", title: "Exchange Your Old Car for a New Volkswagen | Volkswagen Bhubaneswar", description: DESCRIPTION });
}

export default async function ExchangePage() {
  const [options, site] = await Promise.all([getFormOptions(), getSiteSettings()]);
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Exchange" }]}
        eyebrow="Exchange"
        title="Exchange your car for a new Volkswagen"
        subtitle="Tell us about your current car, get it evaluated by our team, and put its value towards a new Volkswagen. We help with the transfer paperwork too."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#exchange-enquiry" size="lg">Get an exchange valuation</ButtonLink>
          {site.salesPhone && <ButtonLink href={telHref(site.salesPhone)} variant="outline-light" size="lg">Call sales: {site.salesPhone}</ButtonLink>}
        </div>
      </PageHero>

      <Steps
        eyebrow="How it works"
        title="Four steps to your new car"
        steps={[
          { title: "Share your car's details", text: "Make, model, year, kilometres and registration number. The form below takes a minute." },
          { title: "Evaluation", text: "Our team inspects the car and makes you an offer based on its condition and history." },
          { title: "Choose your new Volkswagen", text: "The agreed value is adjusted against the price of your new car, reducing what you pay or borrow." },
          { title: "Paperwork", text: "We guide you through the RC transfer forms and, if the car is on a loan, the loan closure." },
        ]}
      />

      <Checklists
        eyebrow="Before the evaluation"
        title="What to keep ready"
        lists={[
          {
            title: "Documents",
            items: ["Registration certificate (RC)", "Valid insurance policy and PUC certificate", "Owner's photo ID and address proof", "Service records, if you have them", "If the car is on a loan: the lender's foreclosure letter, then the NOC and Form 35"],
          },
          {
            title: "What affects the value",
            items: ["Age and kilometres driven", "Overall condition, inside and out", "Regular servicing and records", "Number of previous owners", "Insurance claim history", "Demand for the model"],
          },
        ]}
      />

      <EnquiryBand
        id="exchange-enquiry"
        eyebrow="Exchange valuation"
        title="Tell us about your car"
        text="Share your current car's details and the Volkswagen you are interested in. Our team will call to arrange the evaluation and talk you through the new car's on-road price."
        form={{
          enquiryType: "exchange",
          formId: "exchange-page",
          options,
          fields: ["vehicle", "location", "registration", "message"],
          locationFilter: "showroom",
          openMessage: true,
          messagePlaceholder: "Your current car: make, model, year and kilometres driven",
          submitLabel: "Request a Valuation",
        }}
      />

      <FaqSection title="Exchange questions" faqs={EXCHANGE_FAQS} />
      <RelatedLinks
        links={[
          { href: "/finance", label: "EMI calculator", text: "See what the balance would cost each month on a car loan." },
          { href: "/offers", label: "Current offers", text: "Exchange bonuses appear here, with dates and terms, when they run." },
          { href: "/compare", label: "Compare Volkswagen cars", text: "Narrow down the model before you visit." },
        ]}
      />

      <JsonLd data={serviceJsonLd({ name: "Car exchange for a new Volkswagen", serviceType: "Vehicle trade-in and exchange", path: "/exchange", description: DESCRIPTION })} />
      <JsonLd data={faqJsonLd(EXCHANGE_FAQS)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Exchange", path: "/exchange" }])} />
    </>
  );
}
