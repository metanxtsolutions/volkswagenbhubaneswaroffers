import { LocationCard } from "@/components/content/location-card";
import { ButtonLink } from "@/components/ui/button";
import { PageHero, SectionHeader } from "@/components/ui/section";
import { getAboutSettings, getLocations, getSiteSettings } from "@/lib/data/public";
import { networkAreas } from "@/lib/maps";
import { markdownToHtml } from "@/lib/markdown";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/about",
    title: "About OSL Future | Authorised TATA Motors Dealer in Kolkata",
    description: "Learn about OSL Future, an authorised TATA Motors passenger vehicle dealership serving Kolkata and West Bengal.",
  });
}

export default async function AboutPage() {
  const [about, locations, site] = await Promise.all([getAboutSettings(), getLocations(), getSiteSettings()]);
  return (
    <>
      <PageHero eyebrow="About us" title={`About ${site.dealerName}`} subtitle={about.intro}>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/cars" variant="light">Explore Cars</ButtonLink>
          <ButtonLink href="/contact" variant="outline-light">Contact Us</ButtonLink>
        </div>
      </PageHero>
      <section className="container-x max-w-3xl py-14 sm:py-20">
        <div className="prose-osl" dangerouslySetInnerHTML={{ __html: markdownToHtml(about.body) }} />
      </section>
      {locations.length > 0 && (
        <section className="bg-mist py-14 sm:py-20">
          <div className="container-x">
            <SectionHeader eyebrow="Our network" title="Showroom & workshop network" subtitle={`${locations.length} OSL Future locations across ${networkAreas(locations)} for sales and after-sales.`} />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {locations.map((l) => (
                <LocationCard key={l.slug} l={l} fallbackPhone={l.type === "workshop" ? site.servicePhone : site.salesPhone} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
