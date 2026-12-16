import Link from "next/link";
import { EnquiryBand, FaqSection, RelatedLinks } from "@/components/content/landing";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs, PageHero, SectionHeader } from "@/components/ui/section";
import type { Faq } from "@/db/schema";
import { getFormOptions, getSiteSettings, getVehicles } from "@/lib/data/public";
import { formatDate, telHref } from "@/lib/format";
import { rupees } from "@/lib/maps";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd } from "@/lib/seo";

const PATH = "/on-road-price-bhubaneswar";

export async function generateMetadata() {
  return buildMetadata({
    path: PATH,
    title: "Volkswagen On-Road Price in Bhubaneswar, Odisha",
    description:
      "How the Volkswagen on-road price in Bhubaneswar is worked out: ex-showroom price, Odisha road tax, registration and insurance. Get a written breakup.",
  });
}

const crumbs = [
  { name: "Home", path: "/" },
  { name: "On-road price", path: PATH },
];

const PARTS = [
  { title: "Ex-showroom price", text: "Volkswagen India's price for the variant and colour you choose, including GST and cess." },
  { title: "Odisha road tax", text: "A one-time tax charged as a percentage of the vehicle price, with the rate set by the price slab. Odisha applies the same structure in every district." },
  { title: "Registration and handling", text: "RTO registration, number plates, temporary registration and documentation." },
  { title: "Insurance", text: "A first-year policy for the new car. You choose the cover and any add-ons, which changes the premium." },
  { title: "Accessories and packages", text: "Optional. Accessories, extended warranty and service packages are listed separately, so you decide what to add." },
  { title: "Less any verified offer", text: "If a verified offer applies to your variant, it is taken off the total and shown as its own line." },
];

const FAQS: Faq[] = [
  {
    q: "What is the difference between the ex-showroom and the on-road price?",
    a: "The ex-showroom price is what Volkswagen India publishes for the car. The on-road price adds Odisha road tax, registration and a first-year insurance policy, plus any accessories you choose. The gap depends on the road tax slab for the variant's price and the insurance cover you pick.",
  },
  {
    q: "Is the Volkswagen on-road price the same across Odisha?",
    a: "Broadly, yes. Odisha follows one road tax structure for every district, so the on-road price in Cuttack, Puri, Berhampur or Rourkela is close to the Bhubaneswar figure. The insurance you choose can move it slightly.",
  },
  {
    q: "Can I register the car in my home district instead of Bhubaneswar?",
    a: "Yes. We can complete the registration under the RTO for your district. Share your address proof and we will confirm the process and the timeline for your town.",
  },
  {
    q: "Are accessories compulsory when buying?",
    a: "No. Accessories and value packages are optional. We list them separately in the quote so you can decide what you want and what you would rather skip.",
  },
  {
    q: "How do I get the exact on-road price for my variant?",
    a: "Send an enquiry from this page or call our sales team with the model and variant you want. We send a written, line-by-line breakup with any verified offer applied.",
  },
];

export default async function OnRoadPricePage() {
  const [vehicles, options, site] = await Promise.all([getVehicles(), getFormOptions(), getSiteSettings()]);
  const priced = vehicles.map((v) => ({ v, verified: Boolean(v.startingPrice && v.priceSourceUrl) }));

  return (
    <>
      <PageHero
        eyebrow="On-road price"
        title="Volkswagen on-road price in Bhubaneswar, explained"
        subtitle="The on-road price of a Volkswagen in Bhubaneswar is the ex-showroom price plus Odisha road tax, registration and a first-year insurance policy, with accessories optional. Here is what goes into each line, and how to get a written breakup for the exact variant you want."
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#enquire" size="lg">Get my written breakup</ButtonLink>
          {site.salesPhone && <ButtonLink href={telHref(site.salesPhone)} variant="outline-light" size="lg">Call sales: {site.salesPhone}</ButtonLink>}
        </div>
      </PageHero>

      <div className="container-x pt-6">
        <Breadcrumbs tone="light" items={[{ name: "Home", href: "/" }, { name: "On-road price" }]} />
      </div>

      <section className="container-x py-16 sm:py-20">
        <SectionHeader eyebrow="The breakup" title="What goes into the on-road price?" />
        <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PARTS.map((p, i) => (
            <li key={p.title} className="rounded-[var(--radius-card)] border border-line p-7">
              <span className="text-sm text-muted">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 text-xl font-display">{p.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{p.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-mist py-16 sm:py-20">
        <div className="container-x">
          <SectionHeader
            eyebrow="Starting points"
            title="What are the Volkswagen ex-showroom prices?"
            subtitle="Starting ex-showroom prices published by Volkswagen India, on the date shown. The on-road figure is worked out on the exact variant you choose."
          />
          <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-white">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Model</th>
                  <th scope="col" className="px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Ex-showroom from</th>
                  <th scope="col" className="px-6 py-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Source</th>
                </tr>
              </thead>
              <tbody>
                {priced.map(({ v, verified }) => (
                  <tr key={v.slug} className="border-b border-line last:border-b-0">
                    <th scope="row" className="px-6 py-5 font-display text-base font-normal">
                      <Link href={`/cars/${v.slug}`} className="hover:underline">{v.name}</Link>
                    </th>
                    <td className="px-6 py-5">{verified ? rupees(v.startingPrice!) : <Link href={`/cars/${v.slug}#enquire`} className="underline underline-offset-4">Request current price</Link>}</td>
                    <td className="px-6 py-5 text-muted">
                      {verified ? (
                        <a href={v.priceSourceUrl!} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                          Volkswagen India{v.priceVerifiedAt ? `, checked ${formatDate(v.priceVerifiedAt)}` : ""}
                        </a>
                      ) : (
                        "Not yet confirmed"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-muted">Prices can change without notice. Confirm the current price with our team before booking.</p>
        </div>
      </section>

      <EnquiryBand
        id="enquire"
        eyebrow="Written breakup"
        title="Get your on-road price in writing"
        text="Pick the model and we will send a full line-by-line breakup for your variant, with any verified offer applied."
        form={{ enquiryType: "price_request", formId: "on-road-price", options, fields: ["vehicle", "location", "message"], locationFilter: "showroom", submitLabel: "Send me the breakup", messagePlaceholder: "Variant, colour, your town" }}
      />

      <FaqSection title="On-road price questions" faqs={FAQS} />

      <RelatedLinks
        links={[
          { href: "/finance", label: "Car loan and EMI", text: "Turn the on-road price into a monthly instalment." },
          { href: "/offers", label: "Current offers", text: "Verified offers only, with validity dates and terms." },
          { href: "/volkswagen-showroom", label: "Buying from another town", text: "On-road price and delivery for 22 Odisha towns." },
        ]}
      />

      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={faqJsonLd(FAQS)} />
    </>
  );
}
