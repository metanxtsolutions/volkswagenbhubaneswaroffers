import { Suspense } from "react";
import { Checklists, EnquiryBand, FaqSection, RelatedLinks, Steps } from "@/components/content/landing";
import { EmiCalculator, type EmiVehicle } from "@/components/forms/emi-calculator";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero, SectionHeader } from "@/components/ui/section";
import { getFormOptions, getSiteSettings, getVehicleSummaries } from "@/lib/data/public";
import { FINANCE_FAQS } from "@/lib/faqs";
import { telHref } from "@/lib/format";
import { BRAND } from "@/lib/brand";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd, serviceJsonLd } from "@/lib/seo";

const DESCRIPTION =
  "Estimate the EMI on any Volkswagen with your own rate and tenure, ask about Volkswagen Secure, and let our finance desk arrange your car loan in Bhubaneswar.";

export async function generateMetadata() {
  return buildMetadata({ path: "/finance", title: "Volkswagen Car Loan & EMI Calculator | Bhubaneswar", description: DESCRIPTION });
}

export default async function FinancePage() {
  const [vehicles, options, site] = await Promise.all([getVehicleSummaries(), getFormOptions(), getSiteSettings()]);
  const emiVehicles: EmiVehicle[] = vehicles.map((v) => ({ slug: v.slug, name: v.name, startingPrice: v.startingPrice }));
  return (
    <>
      <PageHero
        eyebrow="Finance"
        title="Volkswagen car loans and EMI calculator in Bhubaneswar"
        crumbs={[{ name: "Home", href: "/" }, { name: "Finance" }]}
        subtitle={`Work out the monthly instalment on any Volkswagen below with the rate you were quoted. ${BRAND.name} then helps you apply with a bank or finance company, or with Volkswagen Secure, and handles the paperwork.`}
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#emi" variant="light" size="lg">Calculate your EMI</ButtonLink>
          {site.salesPhone && <ButtonLink href={telHref(site.salesPhone)} variant="outline-light" size="lg">Call sales: {site.salesPhone}</ButtonLink>}
        </div>
      </PageHero>

      <section id="emi" className="shell band scroll-mt-20">
        <SectionHeader eyebrow="EMI calculator" title="What will my car loan cost each month?" subtitle="Choose a model or enter a price, then add your down payment, the rate you were quoted and a tenure." />
        <Suspense fallback={<div className="h-96 bg-mist" />}>
          <EmiCalculator vehicles={emiVehicles} />
        </Suspense>
      </section>


      <section className="band bg-mist">
        <div className="shell grid gap-12 lg:grid-cols-2 lg:gap-20">
          <SectionHeader
            className="mb-0 sm:mb-0"
            eyebrow="Volkswagen Secure"
            title="A lower EMI with an assured buy back"
            subtitle="Volkswagen Secure is Volkswagen India's finance plan with a guaranteed future value. You pay a smaller instalment over the term, then choose to return the car, keep it or exchange it."
          />
          <div className="grid gap-px self-start border border-hairline bg-hairline sm:grid-cols-3">
            {[
              { value: "Up to 55%", label: "Assured buy back value, as published by Volkswagen India" },
              { value: "Up to 35%", label: "Lower EMI than a standard loan over the same term" },
              { value: "36 or 48", label: "Months, the terms the plan is offered over" },
            ].map((x) => (
              <div key={x.value} className="bg-white p-6">
                <p className="font-display text-3xl font-extralight text-vw-blue">{x.value}</p>
                <p className="mt-2 text-sm leading-6 text-ink-soft">{x.label}</p>
              </div>
            ))}
            <div className="bg-white p-6 sm:col-span-3">
              <p className="text-sm leading-6 text-ink-soft">
                Eligibility, the exact buy back value and the EMI depend on the model, variant, term and lender approval. Our finance desk works out the figures for your car before you sign anything.
              </p>
              <ButtonLink href="#finance-enquiry" variant="secondary" size="sm" className="mt-5">Ask about Volkswagen Secure</ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <Steps
        eyebrow="How it works"
        title="From EMI estimate to delivery"
        steps={[
          { title: "Choose your car", text: "Pick the model and variant, and ask us for its on-road price in your area." },
          { title: "Plan the loan", text: "Decide your down payment and tenure. If you are exchanging a car, its value can go towards the down payment." },
          { title: "Apply with our help", text: "Our team helps you apply with a bank or finance company and keeps track of the documents." },
          { title: "Drive home", text: "Once the loan is sanctioned and paid out, we complete the registration and hand over your new Volkswagen." },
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
        form={{ enquiryType: "finance", formId: "finance-page", options, fields: ["vehicle", "location", "email", "message"], locationFilter: "showroom", submitLabel: "Request a call", messagePlaceholder: "Down payment, tenure, or anything else we should know" }}
      />

      <FaqSection title="Car loan questions" faqs={FINANCE_FAQS} />
      <RelatedLinks
        links={[
          { href: "/exchange", label: "Exchange your car", text: "Get your current car evaluated and put its value towards the new one." },
          { href: "/offers", label: "Current offers", text: "Verified, dated Volkswagen offers when they are running." },
          { href: "/test-drive", label: "Book a test drive", text: "Drive the car before you decide on the loan." },
        ]}
      />

      <JsonLd data={serviceJsonLd({ name: "Volkswagen car finance and loan assistance", serviceType: "Car loan assistance", path: "/finance", description: DESCRIPTION })} />
      <JsonLd data={faqJsonLd(FINANCE_FAQS)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Finance", path: "/finance" }])} />
    </>
  );
}
