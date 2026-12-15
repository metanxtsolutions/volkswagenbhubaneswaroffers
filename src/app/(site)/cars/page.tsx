import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { PageHero } from "@/components/ui/section";
import { Catalogue } from "@/components/vehicle/catalogue";
import { HelpChoosing } from "@/components/vehicle/help-choosing";
import { getFormOptions, getVehicleSummaries } from "@/lib/data/public";
import { CATEGORY_LABELS } from "@/lib/format";
import { breadcrumbJsonLd, buildMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";

export async function generateMetadata() {
  return buildMetadata({
    path: "/cars",
    title: "TATA Cars in Kolkata: All Models & Prices | OSL Future",
    description:
      "Browse every TATA passenger car: SUVs, hatchbacks, sedans and Tata.ev electric cars. Compare features, request Kolkata prices and book a test drive.",
  });
}

export default async function CarsPage() {
  const [vehicles, options] = await Promise.all([getVehicleSummaries(), getFormOptions()]);
  return (
    <>
      <PageHero
        eyebrow="Our cars"
        title="The complete TATA line-up"
        subtitle="Explore every TATA passenger car and Tata.ev, filter by what matters to you, and book a test drive in Kolkata."
      >
        <nav aria-label="Categories" className="flex flex-wrap gap-2">
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <Link key={key} href={`/cars/category/${key}`} className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white/80 hover:border-white/60 hover:text-white">
              {label}
            </Link>
          ))}
        </nav>
      </PageHero>
      <section className="container-x py-14 sm:py-20">
        <Catalogue vehicles={vehicles} />
        <p className="mt-12 text-xs leading-5 text-muted">
          *Starting prices are ex-showroom as published by TATA Motors on tata.cars / ev.tata.cars, and are shown only where TATA Motors publishes them. On-road prices in Kolkata vary by variant. Request a quote for the current price.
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
