import { Suspense } from "react";
import { Checklists, EnquiryBand, FaqSection, RelatedLinks, Steps } from "@/components/content/landing";
import { EmiCalculator, type EmiVehicle } from "@/components/forms/emi-calculator";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero, SectionHeader } from "@/components/ui/section";
import { getFormOptions, getSiteSettings, getVehicleSummaries } from "@/lib/data/public";
import { FINANCE_FAQS } from "@/lib/faqs";
import { telHref } from "@/lib/format";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd, serviceJsonLd } from "@/lib/seo";

const DESCRIPTION =
  "Estimate the EMI on any TATA car or Tata.ev with your own rate and tenure, then let OSL Future help you arrange a car loan in Kolkata.";

export async function generateMetadata() {
  return buildMetadata({ path: "/finance", title: "TATA Car Loan & EMI Calculator, Kolkata | OSL Future", description: DESCRIPTION });
}

export default async function FinancePage() {
  const [vehicles, options, site] = await Promise.all([getVehicleSummaries(), getFormOptions(), getSiteSettings()]);
  const emiVehicles: EmiVehicle[] = vehicles.map((v) => ({ slug: v.slug, name: v.name, startingPrice: v.startingPrice }));
  return (
    <>
      <PageHero
        eyebrow="Finance"
        title="TATA car loans and EMI calculator"
        subtitle="Work out a monthly instalment for any TATA car or Tata.ev, then let our team help you apply for the loan and handle the paperwork."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#emi" size="lg">Calculate your EMI</ButtonLink>
          {site.salesPhone && <ButtonLink href={telHref(site.salesPhone)} variant="outline-light" size="lg">Call sales: {site.salesPhone}</ButtonLink>}
        </div>
      </PageHero>

      <section id="emi" className="container-x scroll-mt-20 py-16 sm:py-24">
        <SectionHeader eyebrow="EMI calculator" title="What will my car loan cost each month?" subtitle="Choose a model or enter a price, then add your down payment, the rate you were quoted and a tenure." />
        <Suspense fallback={<div className="h-96 rounded-[var(--radius-card)] bg-mist" />}>
          <EmiCalculator vehicles={emiVehicles} />
        </Suspense>
      </section>

      <Steps
        eyebrow="How it works"
        title="From EMI estimate to delivery"
        steps={[
          { title: "Choose your car", text: "Pick the model and variant, and ask us for its on-road price in your area." },
          { title: "Plan the loan", text: "Decide your down payment and tenure. If you are exchanging a car, its value can go towards the down payment." },
          { title: "Apply with our help", text: "Our team helps you apply with a bank or finance company and keeps track of the documents." },
          { title: "Drive home", text: "Once the loan is sanctioned and paid out, we complete the registration and hand over your new TATA." },
        ]}
      />

      <Checklists
        eyebrow="Documents"
        title="What lenders usually ask for"
        subtitle="Each lender sets its own list; these are the documents most commonly needed for a new car loan."
        lists={[
          {
            title: "Salaried",
            items: ["PAN card and Aadhaar (or another photo ID and address proof)", "Salary slips for the last three months", "Bank statements for the last six months", "Form 16 or income tax returns", "Passport-size photographs"],
          },
          {
            title: "Self-employed or business owner",
            items: ["PAN card and Aadhaar (or another photo ID and address proof)", "Income tax returns for the last two years", "Bank statements for the last six to twelve months", "Proof of business, such as GST registration or a trade licence", "Passport-size photographs"],
          },
        ]}
      />

      <EnquiryBand
        id="finance-enquiry"
        eyebrow="Loan help"
        title="Talk to us about finance"
        text="Tell us the car you want and we will call to discuss the loan amount, tenure and what lenders are offering, along with today's on-road price."
        form={{ enquiryType: "finance", formId: "finance-page", options, fields: ["vehicle", "location", "email", "message"], locationFilter: "showroom", submitLabel: "Request a Call", messagePlaceholder: "Down payment, tenure, or anything else we should know" }}
      />

      <FaqSection title="Car loan questions" faqs={FINANCE_FAQS} />
      <RelatedLinks
        links={[
          { href: "/exchange", label: "Exchange your car", text: "Get your current car evaluated and put its value towards the new one." },
          { href: "/offers", label: "Current offers", text: "Verified, dated offers on TATA cars when they are running." },
          { href: "/test-drive", label: "Book a test drive", text: "Drive the car before you decide on the loan." },
        ]}
      />

      <JsonLd data={serviceJsonLd({ name: "TATA car finance and loan assistance", serviceType: "Car loan assistance", path: "/finance", description: DESCRIPTION })} />
      <JsonLd data={faqJsonLd(FINANCE_FAQS)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Finance", path: "/finance" }])} />
    </>
  );
}
