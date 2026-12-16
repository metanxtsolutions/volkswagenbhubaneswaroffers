import Link from "next/link";
import { EnquiryBand, FaqSection, Steps } from "@/components/content/landing";
import { LocationCard } from "@/components/content/location-card";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs, PageHero, SectionHeader } from "@/components/ui/section";
import type { Faq } from "@/db/schema";
import { getFormOptions, getLocations, getSiteSettings } from "@/lib/data/public";
import { telHref } from "@/lib/format";
import { areaName, cityPath, networkFor } from "@/lib/local";
import { cities } from "@/lib/odisha-cities";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd } from "@/lib/seo";

const PATH = "/volkswagen-showroom";

export async function generateMetadata() {
  return buildMetadata({
    path: PATH,
    title: "Volkswagen Showroom for Odisha: 22 Towns Served",
    description: `Volkswagen sales and service for Bhubaneswar, Cuttack, Puri, Berhampur, Rourkela, Sambalpur, Balasore and ${cities.length - 7} more Odisha towns, from our Bhubaneswar showroom.`,
  });
}

const crumbs = [
  { name: "Home", path: "/" },
  { name: "Volkswagen across Odisha", path: PATH },
];

export default async function TownsIndexPage() {
  const [site, locations, options] = await Promise.all([getSiteSettings(), getLocations(), getFormOptions()]);
  const net = networkFor(locations, site);
  const showroomAt = net.showroom ? `${areaName(net.showroom)}, ${net.showroom.city}` : "Bhubaneswar";
  const workshopAt = net.workshop ? areaName(net.workshop) : "Bhubaneswar";
  const intro = `${site.brandName} is the authorised Volkswagen India dealer for Bhubaneswar and Odisha. Buyers from ${cities.length} towns across the state are served from our sales showroom at ${showroomAt} and our ${workshopAt} service centre. There are no branches in other towns: we arrange the purchase with you and deliver to your town.`;
  const near = cities.filter((c) => c.distanceKm <= 100);
  const far = cities.filter((c) => c.distanceKm > 100);
  const faqs: Faq[] = [
    {
      q: "Does Volkswagen Bhubaneswar have showrooms outside Bhubaneswar?",
      a: `No. ${site.brandName} has one sales showroom, at ${showroomAt}, and one service centre, at ${workshopAt}. Buyers from other Odisha towns are served from these two centres.`,
    },
    {
      q: "Is the Volkswagen on-road price the same across Odisha?",
      a: "Broadly, yes. Odisha has one road tax structure for every district, so the on-road price in Cuttack, Puri, Berhampur or Rourkela is close to the Bhubaneswar figure. The variant and the insurance cover you choose can move it slightly, so ask us for a written breakup.",
    },
    {
      q: "Can my car be registered in my home district?",
      a: "Yes. We can complete the registration under the RTO for your district. Share your address proof and we will confirm the process and the timeline for your town.",
    },
  ];

  return (
    <>
      <PageHero eyebrow="Across Odisha" title={`Volkswagen for ${cities.length} towns across Odisha, from Bhubaneswar`} subtitle={intro}>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#enquire" size="lg">Check delivery to your town</ButtonLink>
          {net.salesPhone && <ButtonLink href={telHref(net.salesPhone)} variant="outline-light" size="lg">Call {net.salesPhone}</ButtonLink>}
        </div>
      </PageHero>

      <div className="container-x pt-6">
        <Breadcrumbs tone="light" items={[{ name: "Home", href: "/" }, { name: "Volkswagen across Odisha" }]} />
      </div>

      <section className="container-x py-16 sm:py-20">
        <SectionHeader eyebrow="Where we deliver" title="Which Odisha towns do we serve?" subtitle="Each town page has the distance from Bhubaneswar, local questions answered and an enquiry form for that town." />
        {[
          { title: "Within 100 km of Bhubaneswar", list: near },
          { title: "Further across Odisha", list: far },
        ].map((group) => (
          <div key={group.title} className="mt-10 first:mt-0">
            <h3 className="font-display text-xl">{group.title}</h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.list.map((c) => (
                <li key={c.slug}>
                  <Link href={cityPath(c.slug)} className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm hover:border-ink/40">
                    <span className="font-semibold">Volkswagen in {c.name}</span>
                    <span className="text-muted">{c.distanceKm === 0 ? "Home of both centres" : `${c.distanceKm} km`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {locations.length > 0 && (
        <section className="bg-mist py-16 sm:py-20">
          <div className="container-x">
            <SectionHeader eyebrow="Our centres" title="Where are the showroom and service centre?" action={<ButtonLink href="/locations" variant="secondary">Both centres</ButtonLink>} />
            <div className="grid gap-6 md:grid-cols-2">
              {locations.map((l) => (
                <LocationCard key={l.slug} l={l} fallbackPhone={l.type === "workshop" ? site.servicePhone : site.salesPhone} />
              ))}
            </div>
          </div>
        </section>
      )}

      <Steps
        eyebrow="Buying from out of town"
        title="How does buying from another town work?"
        steps={[
          { title: "Tell us the car", text: "Share the model, variant and your town over the phone, WhatsApp or the form below." },
          { title: "Get the price in writing", text: "We send the on-road price and any verified offer for your variant." },
          { title: "Finance and papers", text: "We help you apply for a car loan and tell you which documents can be shared digitally." },
          { title: "Registration and delivery", text: "We register the car under your district RTO and confirm the delivery date before you commit." },
        ]}
      />

      <EnquiryBand
        id="enquire"
        eyebrow="Enquire"
        title="Tell us your town"
        text="We will confirm the on-road price, any verified offer and the delivery timeline for your town."
        form={{ enquiryType: "price_request", formId: "towns-index", options, fields: ["vehicle", "location", "message"], defaultLocation: net.showroom?.slug, locationFilter: "showroom", submitLabel: "Check delivery", messagePlaceholder: "Your town, and anything else we should know" }}
      />

      <FaqSection title="Buying a Volkswagen from elsewhere in Odisha" faqs={faqs} />

      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={faqJsonLd(faqs)} />
    </>
  );
}
