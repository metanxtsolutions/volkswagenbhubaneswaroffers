import { PageHero } from "@/components/ui/section";
import { Compare } from "@/components/vehicle/compare";
import { buildCompareValues } from "@/lib/compare";
import { getVehicles } from "@/lib/data/public";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({ path: "/compare", title: "Compare TATA Cars: Specs, EV Range & Prices | OSL Future", description: "Compare TATA cars side by side: engines, EV range, safety ratings, features and ex-showroom prices, then book a test drive at OSL Future, Kolkata." });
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
      <PageHero eyebrow="Compare" title="Compare TATA models" subtitle="Pick up to three models to compare key specifications side by side." />
      <section className="container-x py-14 sm:py-20">
        <Compare rows={rows} initial={["tata-nexon", "tata-punch"]} />
        <p className="mt-6 text-xs text-muted">*Ex-showroom prices as published by TATA Motors. Specifications as published on tata.cars / ev.tata.cars; blank cells mean the figure is not published there.</p>
      </section>
    </>
  );
}
