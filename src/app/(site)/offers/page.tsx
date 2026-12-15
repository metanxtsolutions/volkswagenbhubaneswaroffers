import { BadgePercent, Briefcase, Repeat } from "lucide-react";
import { OfferCard } from "@/components/content/offer-card";
import { LeadForm } from "@/components/forms/lead-form";
import { PageHero, SectionHeader } from "@/components/ui/section";
import { getFormOptions, getLiveOffers } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/offers",
    title: "TATA Car Offers in Kolkata | OSL Future",
    description:
      "Current TATA car offers in Kolkata from OSL Future, verified and dated. Ask about exchange, finance and corporate schemes for the model you want.",
  });
}

export default async function OffersPage() {
  const [offers, options] = await Promise.all([getLiveOffers(), getFormOptions()]);
  return (
    <>
      <PageHero eyebrow="Offers & promotions" title="Offers on TATA cars" subtitle="Only verified, in-date offers appear here. Benefits vary by model, variant and stock, so ask us for today's position." />
      <section className="container-x py-16 sm:py-20">
        {offers.length > 0 ? (
          <>
            <SectionHeader eyebrow="Live now" title="Current offers" />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {offers.map((o) => (
                <OfferCard key={o.slug} o={o} />
              ))}
            </div>
          </>
        ) : (
          <div className="rounded-[var(--radius-card)] border border-dashed border-line p-10 text-center">
            <p className="font-display text-2xl font-extrabold">No published offers right now</p>
            <p className="mx-auto mt-3 max-w-xl text-muted">
              Manufacturer and dealership schemes change frequently. Share the model you&apos;re interested in and our team will tell you about any benefits currently available.
            </p>
          </div>
        )}
      </section>

      <section className="bg-mist py-16 sm:py-20">
        <div className="container-x">
          <SectionHeader eyebrow="Ways to save" title="Exchange, finance & corporate" subtitle="Ask about these during your enquiry. Eligibility and amounts depend on the scheme running at the time." />
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { icon: Repeat, title: "Exchange evaluation", text: "Get your current car evaluated and put its value towards your new TATA.", cta: "Get an exchange valuation", href: "/exchange" },
              { icon: BadgePercent, title: "Finance options", text: "Estimate your EMI with the rate you were quoted, then get help applying for the loan.", cta: "Open the EMI calculator", href: "/finance" },
              { icon: Briefcase, title: "Corporate schemes", text: "Ask whether your employer qualifies for a corporate scheme on your new TATA.", cta: "Ask about corporate schemes", href: "#enquire" },
            ].map((c) => (
              <div key={c.title} className="flex flex-col rounded-[var(--radius-card)] bg-white p-7 shadow-[var(--shadow-card)]">
                <c.icon className="size-7 text-tata" aria-hidden />
                <h3 className="mt-4 text-xl font-extrabold">{c.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{c.text}</p>
                <a href={c.href} className="font-display mt-auto pt-5 text-sm font-bold text-tata hover:underline">{c.cta} →</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="enquire" className="container-x grid gap-12 py-16 sm:py-20 lg:grid-cols-2">
        <div>
          <p className="eyebrow text-tata">Price & offers</p>
          <h2 className="h-section mt-3">Get today&apos;s best price</h2>
          <p className="mt-4 max-w-md text-muted">We&apos;ll call with today&apos;s on-road price in Kolkata, current offers, exchange value and finance options for your chosen model.</p>
        </div>
        <div className="rounded-[var(--radius-card)] border border-line p-6 shadow-[var(--shadow-card)] sm:p-8">
          <LeadForm enquiryType="offer" formId="offers-page" options={options} fields={["email", "vehicle", "message"]} submitLabel="Get Today's Price" messagePlaceholder="Exchange car, finance, corporate employer…" />
        </div>
      </section>
    </>
  );
}
