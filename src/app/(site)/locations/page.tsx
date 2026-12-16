import { LocationCard } from "@/components/content/location-card";
import { JsonLd } from "@/components/json-ld";
import { PageHero } from "@/components/ui/section";
import { getLocations, getSiteSettings } from "@/lib/data/public";
import { embedUrl, networkAreas, networkCounts } from "@/lib/maps";
import { buildMetadata, dealerJsonLd } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/locations",
    title: "Volkswagen Showroom & Service Centre in Bhubaneswar | Volkswagen Bhubaneswar",
    description:
      "Find Volkswagen Bhubaneswar's sales showroom at Pahal and service centre at Bhanpur, both on NH 16, with addresses, opening hours, phone numbers and directions.",
  });
}

export default async function LocationsPage() {
  const [locations, site] = await Promise.all([getLocations(), getSiteSettings()]);
  const primary = locations[0];
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Locations" }]}
        eyebrow="Find us"
        title={`Visit ${site.brandName}`}
        subtitle={`${networkCounts(locations, { showroom: "sales showroom", workshop: "service centre", joiner: " and " })} in ${networkAreas(locations)}, both on NH 16. Get directions, call, or send an enquiry.`}
      />
      <section className="shell band">
        <div className="grid gap-6 md:grid-cols-2">
          {locations.map((l) => (
            <LocationCard key={l.slug} l={l} fallbackPhone={l.type === "workshop" ? site.servicePhone : site.salesPhone} />
          ))}
        </div>
        {primary && (
          <div className="mt-12 overflow-hidden border border-hairline">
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
