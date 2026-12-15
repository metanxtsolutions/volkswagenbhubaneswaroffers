import Link from "next/link";
import { FaqList } from "@/components/content/faq-list";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero } from "@/components/ui/section";
import { getLocations, getSiteSettings, getVehicleSummaries } from "@/lib/data/public";
import { dealerFaqs, EV_FAQS, EXCHANGE_FAQS, FINANCE_FAQS, INSURANCE_FAQS, serviceFaqs } from "@/lib/faqs";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/faq",
    title: "TATA Car Buying & Service FAQs | OSL Future, Kolkata",
    description:
      "Answers on buying a TATA car in Kolkata: prices, test drives, car loans, exchange, Tata.ev batteries, insurance and servicing at OSL Future.",
  });
}

export default async function FaqPage() {
  const [site, locations, vehicles] = await Promise.all([getSiteSettings(), getLocations(), getVehicleSummaries()]);
  const workshops = locations.filter((l) => l.type !== "showroom");
  const groups = [
    { id: "buying", title: "Buying from OSL Future", faqs: dealerFaqs(site, locations, vehicles.map((v) => v.name)), more: { href: "/cars", label: "Explore all TATA cars" } },
    { id: "finance", title: "Car loans and EMI", faqs: FINANCE_FAQS, more: { href: "/finance", label: "Use the EMI calculator" } },
    { id: "exchange", title: "Exchanging your car", faqs: EXCHANGE_FAQS, more: { href: "/exchange", label: "Get an exchange valuation" } },
    { id: "electric", title: "Tata.ev electric cars", faqs: EV_FAQS, more: { href: "/electric-vehicles", label: "See the Tata.ev range" } },
    { id: "service", title: "Service and repairs", faqs: serviceFaqs(site, workshops), more: { href: "/service", label: "Book a service" } },
    { id: "insurance", title: "Car insurance", faqs: INSURANCE_FAQS, more: { href: "/insurance", label: "Get a renewal quote" } },
  ];
  return (
    <>
      <PageHero eyebrow="FAQs" title="Questions about buying and owning a TATA" subtitle="Straight answers on prices, test drives, loans, exchange, electric cars, insurance and servicing at OSL Future.">
        <nav aria-label="FAQ topics" className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="rounded-full border border-white/25 px-4 py-2 text-sm font-semibold text-white/85 hover:border-white/60 hover:text-white">
              {g.title}
            </a>
          ))}
        </nav>
      </PageHero>
      <div className="container-x space-y-16 py-16 sm:py-24">
        {groups.map((g) => (
          <section key={g.id} id={g.id} className="scroll-mt-24">
            <h2 className="h-section mb-6">{g.title}</h2>
            <FaqList faqs={g.faqs} />
            <Link href={g.more.href} className="mt-4 inline-block text-sm font-semibold text-tata hover:underline">{g.more.label} →</Link>
          </section>
        ))}
        <div className="rounded-[var(--radius-card)] bg-mist p-8 sm:p-10">
          <h2 className="text-2xl font-extrabold">Still have a question?</h2>
          <p className="mt-2 text-muted">Leave your number and our team will call you back, or reach us by phone or WhatsApp.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/contact#callback">Request a callback</ButtonLink>
            <ButtonLink href="/locations" variant="secondary">Find a showroom</ButtonLink>
          </div>
        </div>
      </div>
      <JsonLd data={faqJsonLd(groups.flatMap((g) => g.faqs))} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "FAQs", path: "/faq" }])} />
    </>
  );
}
