import Link from "next/link";
import { FaqList } from "@/components/content/faq-list";
import { JsonLd } from "@/components/json-ld";
import { Arrow } from "@/components/ui/arrow";
import { ButtonLink } from "@/components/ui/button";
import { PageHero } from "@/components/ui/section";
import { getLocations, getSiteSettings, getVehicleSummaries } from "@/lib/data/public";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd } from "@/lib/seo";
import { dealerFaqs, EXCHANGE_FAQS, FINANCE_FAQS, INSURANCE_FAQS, serviceFaqs, USED_CAR_FAQS, WARRANTY_FAQS } from "@/lib/faqs";

export async function generateMetadata() {
  return buildMetadata({
    path: "/faq",
    title: "Volkswagen Buying, Warranty & Service FAQs | Volkswagen Bhubaneswar",
    description:
      "Answers on buying a Volkswagen in Bhubaneswar: prices, test drives, car loans, exchange, warranty, Das WeltAuto pre-owned cars, insurance and servicing.",
  });
}

export default async function FaqPage() {
  const [site, locations, vehicles] = await Promise.all([getSiteSettings(), getLocations(), getVehicleSummaries()]);
  const workshops = locations.filter((l) => l.type !== "showroom");
  const groups = [
    { id: "buying", title: `Buying from ${site.brandName}`, faqs: dealerFaqs(site, locations, vehicles.map((v) => v.name)), more: { href: "/cars", label: "Explore all Volkswagen cars" } },
    { id: "finance", title: "Car loans and EMI", faqs: FINANCE_FAQS, more: { href: "/finance", label: "Use the EMI calculator" } },
    { id: "exchange", title: "Exchanging your car", faqs: EXCHANGE_FAQS, more: { href: "/exchange", label: "Get an exchange valuation" } },
    { id: "warranty", title: "Warranty and roadside assistance", faqs: WARRANTY_FAQS, more: { href: "/service/roadside-assistance", label: "About roadside assistance" } },
    { id: "service", title: "Service and repairs", faqs: serviceFaqs(site, workshops), more: { href: "/service", label: "Book a service" } },
    { id: "used-cars", title: "Das WeltAuto pre-owned cars", faqs: USED_CAR_FAQS, more: { href: "/used-cars", label: "Buy or sell a pre-owned car" } },
    { id: "insurance", title: "Car insurance", faqs: INSURANCE_FAQS, more: { href: "/insurance", label: "Get a renewal quote" } },
  ];
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "FAQs" }]}
        eyebrow="FAQs"
        title="Questions about buying and owning a Volkswagen"
        subtitle="Straight answers on prices, test drives, loans, exchange, warranty, pre-owned cars, insurance and servicing."
      >
        <nav aria-label="FAQ topics" className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="border border-white/25 px-4 py-2 text-sm text-white/85 transition-colors hover:border-vw-cyan hover:text-white">
              {g.title}
            </a>
          ))}
        </nav>
      </PageHero>
      <div className="shell band space-y-16">
        {groups.map((g) => (
          <section key={g.id} id={g.id} className="scroll-mt-[calc(var(--header-h)+1.5rem)]">
            <h2 className="h-section mb-6 text-vw-blue">{g.title}</h2>
            <FaqList faqs={g.faqs} />
            <Link href={g.more.href} className="arrow-link mt-5 text-sm text-vw-cyan-deep">
              {g.more.label} <Arrow />
            </Link>
          </section>
        ))}
        <div className="bg-mist p-8 sm:p-10">
          <h2 className="h-title text-vw-blue">Still have a question?</h2>
          <p className="mt-2 text-ink-soft">Leave your number and our team will call you back, or reach us by phone or WhatsApp.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/contact#callback">Request a callback</ButtonLink>
            <ButtonLink href="/locations" variant="secondary">Find us</ButtonLink>
          </div>
        </div>
      </div>
      <JsonLd data={faqJsonLd(groups.flatMap((g) => g.faqs))} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "FAQs", path: "/faq" }])} />
    </>
  );
}
