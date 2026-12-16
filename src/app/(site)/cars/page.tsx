import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { PageHero } from "@/components/ui/section";
import { Catalogue } from "@/components/vehicle/catalogue";
import { HelpChoosing } from "@/components/vehicle/help-choosing";
import { BRAND } from "@/lib/brand";
import { getFormOptions, getVehicleSummaries } from "@/lib/data/public";
import { CATEGORY_LABELS } from "@/lib/format";
import { breadcrumbJsonLd, buildMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";

export async function generateMetadata() {
  return buildMetadata({
    path: "/cars",
    title: "Volkswagen Cars in Bhubaneswar: All Models & Prices",
    description:
      "Every Volkswagen sold in India: Taigun, Virtus, Tayron R-Line, Tiguan R-Line and Golf GTI. Compare prices and specifications and book a test drive in Bhubaneswar.",
  });
}

export default async function CarsPage() {
  const [vehicles, options] = await Promise.all([getVehicleSummaries(), getFormOptions()]);
  const names = vehicles.map((v) => v.shortName);
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join("");
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Cars" }]}
        eyebrow="Our cars"
        title="Volkswagen cars in Bhubaneswar"
        subtitle={`${BRAND.name} sells all ${vehicles.length} current Volkswagen models in India: the ${list}. Filter by body type, fuel or budget, then book a test drive at our Pahal showroom.`}
      >
        <nav aria-label="Categories" className="flex flex-wrap gap-2">
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <Link key={key} href={`/cars/category/${key}`} className="rounded-full border border-white/30 px-4 py-2 text-sm text-white/85 transition-colors hover:border-white hover:text-white">
              {label}
            </Link>
          ))}
        </nav>
      </PageHero>
      <section className="shell band">
        <Catalogue vehicles={vehicles} />
        <p className="mt-12 text-xs leading-5 text-ink-faint">
          *Starting prices are ex-showroom as published by {BRAND.oemCountryName}, shown only where we have checked them against the official source. On-road prices in Odisha vary by variant, so ask us for a quote.
        </p>
      </section>
      <HelpChoosing options={options} formId="cars-help" />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          itemListElement: vehicles.map((v, i) => ({ "@type": "ListItem", position: i + 1, url: siteUrl(`/cars/${v.slug}`), name: v.name })),
        }}
      />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Cars", path: "/cars" }])} />
    </>
  );
}
