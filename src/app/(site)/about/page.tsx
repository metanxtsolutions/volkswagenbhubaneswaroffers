import { LocationCard } from "@/components/content/location-card";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero, SectionHeader } from "@/components/ui/section";
import { getAboutSettings, getLocations, getSiteSettings, getTestimonials } from "@/lib/data/public";
import { networkAreas, networkCounts } from "@/lib/maps";
import { markdownToHtml } from "@/lib/markdown";
import { breadcrumbJsonLd, buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/about",
    title: "About Volkswagen Bhubaneswar | Authorised Volkswagen Dealer in Odisha",
    description: "Volkswagen Bhubaneswar is an authorised Volkswagen India dealer, with a sales showroom at Pahal and a service centre at Bhanpur, both on NH 16.",
  });
}

export default async function AboutPage() {
  const [about, locations, site, reviews] = await Promise.all([getAboutSettings(), getLocations(), getSiteSettings(), getTestimonials()]);
  return (
    <>
      <PageHero crumbs={[{ name: "Home", href: "/" }, { name: "About" }]} eyebrow="About us" title={`About ${site.dealerName}`} subtitle={about.intro}>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/cars" variant="light">Explore Cars</ButtonLink>
          <ButtonLink href="/contact" variant="outline-light">Contact Us</ButtonLink>
        </div>
      </PageHero>
      <section className="shell band">
        <div className="prose-vw max-w-3xl" dangerouslySetInnerHTML={{ __html: markdownToHtml(about.body) }} />
      </section>

      {/* /reviews redirects here. Only published reviews with the customer's consent are listed; none, no section. */}
      {reviews.length > 0 && (
        <section id="reviews" className="shell scroll-mt-[calc(var(--header-h)+1rem)] pb-16 sm:pb-24">
          <SectionHeader eyebrow="Reviews" title="What our customers say" />
          <div className="grid gap-px border border-hairline bg-hairline md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="flex flex-col bg-white p-7 sm:p-8">
                {r.rating ? <p className="text-sm text-vw-cyan-deep" aria-label={`Rated ${r.rating} out of 5`}>{"★".repeat(r.rating)}</p> : null}
                <blockquote className="mt-3 leading-7 text-ink">&ldquo;{r.quote}&rdquo;</blockquote>
                <figcaption className="mt-auto pt-5 text-sm text-ink-soft">
                  <span className="text-vw-blue">{r.customerName}</span>
                  {[r.locality, r.vehicle].filter(Boolean).length > 0 && <span>, {[r.locality, r.vehicle].filter(Boolean).join(", ")}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {locations.length > 0 && (
        <section className="band bg-mist">
          <div className="shell">
            <SectionHeader
              eyebrow="Where to find us"
              title="Showroom and service centre"
              subtitle={`${networkCounts(locations, { showroom: "sales showroom", workshop: "service centre", joiner: " and " })} in ${networkAreas(locations)} for sales and after-sales.`}
            />
            <div className="grid gap-6 md:grid-cols-2">
              {locations.map((l) => (
                <LocationCard key={l.slug} l={l} fallbackPhone={l.type === "workshop" ? site.servicePhone : site.salesPhone} />
              ))}
            </div>
          </div>
        </section>
      )}
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "About", path: "/about" }])} />
    </>
  );
}
