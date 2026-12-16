import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqSection, EnquiryBand, RelatedLinks } from "@/components/content/landing";
import { LocationCard } from "@/components/content/location-card";
import { OfferCard } from "@/components/content/offer-card";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs, PageHero, SectionHeader } from "@/components/ui/section";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { getFormOptions, getLiveOffers, getLocations, getSiteSettings, getVehicleSummaries } from "@/lib/data/public";
import { formatDate, telHref } from "@/lib/format";
import { areaName, cityDistance, cityFaqs, cityIntro, cityPath, nearbyCities, networkFor } from "@/lib/local";
import { cities, cityBySlug, CITIES_UPDATED } from "@/lib/odisha-cities";
import { breadcrumbJsonLd, buildMetadata, dealerServesTownJsonLd, faqJsonLd } from "@/lib/seo";

/** Blocking render: unknown towns return a real 404, the 22 known ones are prerendered. */
export const instant = false;

export function generateStaticParams() {
  return cities.map((c) => ({ city: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/volkswagen-showroom/[city]">) {
  const { city: slug } = await params;
  const c = cityBySlug(slug);
  if (!c) return { title: "Town not found", robots: { index: false } };
  const home = c.distanceKm === 0;
  return buildMetadata({
    path: cityPath(c.slug),
    title: home ? "Volkswagen Showroom in Bhubaneswar: Price & Test Drive" : `Volkswagen in ${c.name}: Price, Offers & Test Drive`,
    description: home
      ? "Volkswagen Bhubaneswar: sales showroom at Pahal and service centre at Bhanpur. On-road price, verified offers, test drives, finance and servicing."
      : `Volkswagen for ${c.name} buyers, served from our Bhubaneswar showroom about ${c.distanceKm} km away: on-road price, verified offers, test drives, finance and delivery.`,
  });
}

/** Lists in running text: "a, b and c". */
const and = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? ""));

export default async function TownPage({ params }: PageProps<"/volkswagen-showroom/[city]">) {
  const { city: slug } = await params;
  const c = cityBySlug(slug);
  if (!c) notFound();
  const [site, locations, vehicles, offers, options] = await Promise.all([getSiteSettings(), getLocations(), getVehicleSummaries(), getLiveOffers(), getFormOptions()]);
  const net = networkFor(locations, site);
  const home = c.distanceKm === 0;
  const faqs = cityFaqs(c, net);
  const popular = vehicles.find((v) => v.slug === c.popularModel) ?? vehicles[0];
  const nearby = nearbyCities(c, cities, 6);
  const centres = [net.showroom, net.workshop].filter((l) => l !== undefined);
  const showroomName = net.showroom ? areaName(net.showroom) : "Bhubaneswar";
  const workshopName = net.workshop ? areaName(net.workshop) : "Bhubaneswar";
  const path = cityPath(c.slug);
  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Volkswagen across Odisha", path: "/volkswagen-showroom" },
    { name: c.name, path },
  ];

  const facts = [
    { label: "District", value: c.district },
    { label: "From Bhubaneswar", value: home ? "In the city" : `About ${c.distanceKm} km` },
    { label: "Drive time", value: home ? "Both centres are here" : c.driveTime.replace(/^about/, "About") },
    { label: "Sales showroom", value: showroomName },
    { label: "Service centre", value: workshopName },
  ];

  return (
    <>
      <PageHero
        eyebrow={`${c.district} district, Odisha`}
        title={home ? "Volkswagen showroom and service centre in Bhubaneswar" : `Volkswagen in ${c.name}: served from our Bhubaneswar showroom`}
        subtitle={cityIntro(c, net)}
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#enquire" size="lg">Get my on-road price</ButtonLink>
          <ButtonLink href="/test-drive" variant="outline-light" size="lg">Book a test drive</ButtonLink>
          {net.salesPhone && <ButtonLink href={telHref(net.salesPhone)} variant="outline-light" size="lg">Call {net.salesPhone}</ButtonLink>}
        </div>
      </PageHero>

      <div className="container-x pt-6">
        <Breadcrumbs tone="light" items={crumbs.map((cr, i) => (i < crumbs.length - 1 ? { name: cr.name, href: cr.path } : { name: cr.name }))} />
      </div>

      <section aria-label={`${c.name} at a glance`} className="container-x">
        <dl className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
          {facts.map((f) => (
            <div key={f.label} className="bg-mist px-6 py-5">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{f.label}</dt>
              <dd className="mt-2 font-display text-lg">{f.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-muted">Distances and drive times are approximate, by road from Bhubaneswar. Last updated {formatDate(CITIES_UPDATED)}.</p>
      </section>

      <section className="container-x grid gap-12 py-16 sm:py-24 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7">
          <div>
            <h2 className="h-section">{popular ? `Why do ${c.name} buyers choose the ${popular.shortName}?` : `Buying a Volkswagen in ${c.name}`}</h2>
            <div className="mt-6 space-y-4 text-base leading-7 text-muted">
              <p>{c.note}</p>
              <p>{c.intro}</p>
            </div>
          </div>
          <div>
            <h2 className="h-section">Which areas of {c.name} do we cover?</h2>
            <p className="mt-6 text-base leading-7 text-muted">
              {c.name}, {c.knownAs}, is {cityDistance(c)}. We work with buyers across {c.district} district, including {and(c.areas)}. Landmarks our team knows here include {and(c.landmarks)}.
            </p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {c.areas.map((a) => (
                <li key={a} className="rounded-full border border-line px-4 py-2 text-sm text-ink/80">{a}</li>
              ))}
            </ul>
          </div>
        </div>
        {popular && (
          <aside className="lg:col-span-5">
            <p className="eyebrow mb-4 text-muted">Most asked for in {c.name}</p>
            <VehicleCard v={popular} />
            <p className="mt-4 text-sm">
              <Link href={`/cars/${popular.slug}`} className="font-semibold underline underline-offset-4">See the {popular.shortName} in full</Link>
              {" · "}
              <Link href="/cars" className="font-semibold underline underline-offset-4">All Volkswagen models</Link>
            </p>
          </aside>
        )}
      </section>

      <section className="bg-mist py-16 sm:py-24">
        <div className="container-x">
          <SectionHeader
            eyebrow="Offers and price"
            title={`Is there a Volkswagen offer for ${c.name} buyers right now?`}
            subtitle={
              offers.length
                ? `Yes. These offers are verified and in date, and apply to buyers from ${c.name} on the same terms as in Bhubaneswar. Each has its own validity dates and terms.`
                : `Not one we can publish today. We list an offer only once it is verified, with validity dates and terms, and none is live right now. Schemes change during the month, so ask us and we will send the current one for ${c.name} in writing before you book.`
            }
            action={<ButtonLink href="/offers" variant="secondary">All offers</ButtonLink>}
          />
          {offers.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {offers.slice(0, 3).map((o) => (
                <OfferCard key={o.slug} o={o} />
              ))}
            </div>
          )}
          <p className="mt-8 max-w-3xl text-sm leading-6 text-muted">
            The on-road price for {c.name} is the ex-showroom price plus Odisha road tax, registration and insurance. Road tax follows one structure across Odisha, so it is broadly the same as in Bhubaneswar.{" "}
            <Link href="/on-road-price-bhubaneswar" className="font-semibold text-ink underline underline-offset-4">How the on-road price is worked out</Link>
          </p>
        </div>
      </section>

      {centres.length > 0 && (
        <section className="container-x py-16 sm:py-24">
          <SectionHeader
            eyebrow="Nearest centres"
            title={home ? "Where are the Volkswagen showroom and service centre?" : `Where is the nearest Volkswagen showroom to ${c.name}?`}
            subtitle={
              home
                ? "Both of our centres are in Bhubaneswar. Call ahead or send an enquiry and we will have the right person ready."
                : `${c.name} has no ${site.brandName} branch. Buyers from ${c.name} are served from these two centres in Bhubaneswar.`
            }
            action={<ButtonLink href="/locations" variant="secondary">Both centres</ButtonLink>}
          />
          <div className="grid gap-6 md:grid-cols-2">
            {centres.map((l) => (
              <LocationCard key={l.slug} l={l} fallbackPhone={l.type === "workshop" ? site.servicePhone : site.salesPhone} />
            ))}
          </div>
        </section>
      )}

      <EnquiryBand
        id="enquire"
        eyebrow={`Enquire from ${c.name}`}
        title={`Get your Volkswagen on-road price for ${c.name}`}
        text={`Share your details and our sales team will call with the on-road price for your variant, any verified offer and the delivery timeline for ${c.name}.`}
        form={{
          enquiryType: "price_request",
          formId: `city-${c.slug}`,
          options,
          fields: ["vehicle", "location", "message"],
          defaultVehicle: popular?.slug,
          defaultLocation: net.showroom?.slug,
          locationFilter: "showroom",
          submitLabel: "Get my price",
          messagePlaceholder: `Your area in ${c.name}, and anything else we should know`,
        }}
      />

      <FaqSection title={`Volkswagen in ${c.name}: common questions`} faqs={faqs} />

      <section className="container-x pb-16 sm:pb-20">
        <h2 className="h-section">Other towns near {c.name}</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {nearby.map((n) => (
            <li key={n.slug}>
              <Link href={cityPath(n.slug)} className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm hover:border-ink/40">
                <span className="font-semibold">Volkswagen in {n.name}</span>
                <span className="text-muted">{n.distanceKm === 0 ? "Home of both centres" : `${n.distanceKm} km from Bhubaneswar`}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm">
          <Link href="/volkswagen-showroom" className="font-semibold underline underline-offset-4">All {cities.length} towns we serve across Odisha</Link>
        </p>
      </section>

      <RelatedLinks
        links={[
          { href: "/on-road-price-bhubaneswar", label: "On-road price", text: "What goes into the on-road price in Odisha, line by line." },
          { href: "/finance", label: "Car loan and EMI", text: "Estimate your EMI and get help applying for a loan." },
          { href: "/exchange", label: "Exchange your car", text: "Have your current car valued towards a new Volkswagen." },
        ]}
      />

      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd data={dealerServesTownJsonLd(site.brandName, { name: c.name, district: c.district, path })} />
    </>
  );
}
