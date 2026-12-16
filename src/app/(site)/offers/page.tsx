import { BadgePercent, Briefcase, Repeat } from "lucide-react";
import Link from "next/link";
import { OfferCard } from "@/components/content/offer-card";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { Arrow } from "@/components/ui/arrow";
import { Kicker, PageHero, SectionHeader } from "@/components/ui/section";
import { BRAND } from "@/lib/brand";
import { getFormOptions, getLiveOffers } from "@/lib/data/public";
import { formatDate } from "@/lib/format";
import { breadcrumbJsonLd, buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/offers",
    title: "Volkswagen Offers in Bhubaneswar This Month",
    description:
      "Current Volkswagen offers in Bhubaneswar, verified and dated. Ask about exchange, finance and corporate schemes on the Taigun, Virtus, Tayron R-Line and more.",
  });
}

export default async function OffersPage() {
  const [offers, options] = await Promise.all([getLiveOffers(), getFormOptions()]);
  const latestEnd = offers.map((o) => o.validTo).sort().at(-1);
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Offers" }]}
        eyebrow="Offers"
        title="Volkswagen offers in Bhubaneswar"
        subtitle={
          offers.length > 0
            ? `${offers.length} verified ${offers.length === 1 ? "offer is" : "offers are"} running at ${BRAND.name}${latestEnd ? `, valid until ${formatDate(latestEnd)} at the latest` : ""}. Benefits vary by model, variant and stock, so ask us for the figure on the car you want.`
            : `There is no published offer at ${BRAND.name} today. Schemes change often and we only list ones we have verified, so ask us what is running on the model you want.`
        }
      />
      <section className="shell band">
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
          <div className="border border-hairline bg-mist p-8 text-center sm:p-12">
            <p className="h-title text-vw-blue">No published offers right now</p>
            <p className="mx-auto mt-3 max-w-xl text-ink-soft">
              Manufacturer and dealership schemes change often. Tell us the model you like and our team will share any benefit currently available.
            </p>
            <Link href="#enquire" className="arrow-link mt-6 inline-flex text-sm">
              Ask about current benefits <Arrow />
            </Link>
          </div>
        )}
      </section>

      <section className="band bg-mist">
        <div className="shell">
          <SectionHeader eyebrow="Ways to save" title="Exchange, finance and corporate" subtitle="Ask about these when you enquire. Eligibility and amounts depend on the scheme running at the time." />
          <div className="grid gap-px border border-hairline bg-hairline md:grid-cols-3">
            {[
              { icon: Repeat, title: "Exchange evaluation", text: "Get your current car evaluated and put its value towards your new Volkswagen.", cta: "Get an exchange valuation", href: "/exchange" },
              { icon: BadgePercent, title: "Finance options", text: "Estimate your EMI with the rate you were quoted, then get help applying for the loan.", cta: "Open the EMI calculator", href: "/finance" },
              { icon: Briefcase, title: "Corporate schemes", text: "Ask whether your employer qualifies for a corporate scheme on your new Volkswagen.", cta: "Ask about corporate schemes", href: "#enquire" },
            ].map((c) => (
              <div key={c.title} className="flex flex-col bg-white p-7 lg:p-8">
                <c.icon className="size-6 text-vw-cyan-deep" aria-hidden />
                <h3 className="mt-5 text-xl font-light text-vw-blue">{c.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-soft">{c.text}</p>
                <Link href={c.href} className="arrow-link mt-auto pt-6 text-sm">
                  {c.cta} <Arrow />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="enquire" className="shell band grid gap-12 lg:grid-cols-2">
        <div>
          <Kicker>Price and offers</Kicker>
          <h2 className="h-section mt-5 text-vw-blue">Get today&apos;s price</h2>
          <p className="mt-5 max-w-md text-lead font-light text-ink-soft">We call with the on-road price in Odisha, the offers running today, your exchange value and finance options for your chosen model.</p>
        </div>
        <div className="border border-hairline p-6 sm:p-8">
          <LeadForm enquiryType="offer" formId="offers-page" options={options} fields={["email", "vehicle", "message"]} submitLabel="Get today's price" messagePlaceholder="Exchange car, finance, corporate employer" />
        </div>
      </section>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Offers", path: "/offers" }])} />
    </>
  );
}
