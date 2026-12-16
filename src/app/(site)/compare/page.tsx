import { PageHero } from "@/components/ui/section";
import { Compare } from "@/components/vehicle/compare";
import { BRAND } from "@/lib/brand";
import { buildCompareValues } from "@/lib/compare";
import { getVehicles } from "@/lib/data/public";
import { breadcrumbJsonLd, buildMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";

export async function generateMetadata() {
  return buildMetadata({
    path: "/compare",
    title: "Compare Volkswagen Cars: Specs, Safety & Prices",
    description: "Compare the Volkswagen Taigun, Virtus, Tayron R-Line, Tiguan R-Line and Golf GTI side by side: engines, safety, features and ex-showroom prices.",
  });
}

export default async function ComparePage() {
  const vehicles = await getVehicles();
  const rows = vehicles.map((v) => ({
    slug: v.slug,
    name: v.name,
    silhouette: v.silhouette,
    accentColor: v.accentColor,
    isElectric: v.isElectric,
    cardImage: v.cardImage,
    values: buildCompareValues(v),
  }));
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Compare" }]}
        eyebrow="Compare"
        title="Compare Volkswagen models"
        subtitle="Pick up to three Volkswagen models to see engines, safety, features and ex-showroom prices side by side. Then book a test drive of the one you like at our Bhubaneswar showroom."
      />
      <section className="shell band">
        <Compare rows={rows} initial={vehicles.slice(0, 2).map((v) => v.slug)} />
        <p className="mt-6 text-xs text-ink-faint">
          *Ex-showroom prices and specifications as published by {BRAND.oemCountryName}. A blank cell means the figure is not published there.
        </p>
      </section>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Compare", path: "/compare" }])} />
    </>
  );
}
