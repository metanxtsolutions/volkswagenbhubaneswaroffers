import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero } from "@/components/ui/section";
import { Catalogue } from "@/components/vehicle/catalogue";
import { HelpChoosing } from "@/components/vehicle/help-choosing";
import { getFormOptions, getVehicleSummaries } from "@/lib/data/public";
import { CATEGORY_LABELS, CATEGORY_SEO } from "@/lib/format";
import { breadcrumbJsonLd, buildMetadata } from "@/lib/seo";

/** Blocking render: unknown slugs return a real 404, known ones are prerendered. */
export const instant = false;

export function generateStaticParams() {
  return Object.keys(CATEGORY_LABELS).map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps<"/cars/category/[category]">) {
  const { category } = await params;
  const seo = CATEGORY_SEO[category];
  if (!seo) return {};
  return buildMetadata({ path: `/cars/category/${category}`, title: seo.title, description: seo.description });
}

export default async function CategoryPage({ params }: PageProps<"/cars/category/[category]">) {
  const { category } = await params;
  const seo = CATEGORY_SEO[category];
  if (!seo) notFound();
  const [all, options] = await Promise.all([getVehicleSummaries(), getFormOptions()]);
  const vehicles = all.filter((v) => v.category === category);
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Cars", href: "/cars" }, { name: CATEGORY_LABELS[category] }]}
        eyebrow={CATEGORY_LABELS[category]}
        title={`${seo.h1} in Bhubaneswar`}
        subtitle={seo.intro}
      >
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/test-drive" variant="light">Book a test drive</ButtonLink>
          <ButtonLink href="/cars" variant="outline-light">All cars</ButtonLink>
        </div>
      </PageHero>
      <section className="shell band">
        <Catalogue vehicles={vehicles} />
      </section>
      <HelpChoosing options={options} formId={`help-${category}`} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Cars", path: "/cars" },
          { name: CATEGORY_LABELS[category], path: `/cars/category/${category}` },
        ])}
      />
    </>
  );
}
