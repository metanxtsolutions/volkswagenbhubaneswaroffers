import { LocationCard } from "@/components/content/location-card";
import { JsonLd } from "@/components/json-ld";
import { PageHero } from "@/components/ui/section";
import { getLocations, getSiteSettings } from "@/lib/data/public";
import { embedUrl, networkAreas, networkCounts } from "@/lib/maps";
import { buildMetadata, dealerJsonLd } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/locations",
    title: "TATA Showrooms & Workshops in Kolkata | OSL Future",
    description:
      "Find OSL Future's 5 TATA showrooms and 4 service centres in Kolkata, North 24 Parganas and Hooghly, with addresses, phone numbers and directions.",
  });
}

export default async function LocationsPage() {
  const [locations, site] = await Promise.all([getLocations(), getSiteSettings()]);
  const primary = locations[0];
  return (
    <>
      <PageHero eyebrow="Dealership locator" title="Find TATA OSL Future near you" subtitle={`${networkCounts(locations)} across ${networkAreas(locations)}. Get directions, call, or send an enquiry.`} />
      <section className="container-x py-14 sm:py-20">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {locations.map((l) => (
            <LocationCard key={l.slug} l={l} fallbackPhone={l.type === "workshop" ? site.servicePhone : site.salesPhone} />
          ))}
        </div>
        {primary && (
          <div className="mt-12 overflow-hidden rounded-[var(--radius-card)] border border-line">
            <iframe
              title={`Map: ${primary.name}`}
              src={embedUrl(primary)}
              className="h-[420px] w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        )}
      </section>
      <JsonLd data={dealerJsonLd(site, locations)} />
    </>
  );
}
