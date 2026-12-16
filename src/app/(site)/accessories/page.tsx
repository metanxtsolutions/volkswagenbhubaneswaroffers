import { Armchair, Package, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { EnquiryBand, RelatedLinks } from "@/components/content/landing";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero, SectionHeader } from "@/components/ui/section";
import { getFormOptions, getVehicleSummaries } from "@/lib/data/public";
import { breadcrumbJsonLd, buildMetadata, serviceJsonLd } from "@/lib/seo";

const DESCRIPTION =
  "Genuine Volkswagen accessories for your Taigun, Virtus or other Volkswagen, fitted at our Bhanpur service centre in Bhubaneswar. Ask for prices by model.";

const KINDS = [
  { icon: ShieldCheck, title: "Protection", text: "Accessories that guard the paint, underbody and cabin against everyday wear." },
  { icon: Armchair, title: "Comfort & interior", text: "Seat covers, mats and other interior accessories made for your model's cabin." },
  { icon: Sparkles, title: "Styling", text: "Exterior and interior styling pieces designed to match your Volkswagen." },
  { icon: Package, title: "Utility", text: "Storage and convenience accessories for daily use and long drives." },
];

export async function generateMetadata() {
  return buildMetadata({ path: "/accessories", title: "Genuine Volkswagen Accessories in Bhubaneswar | Volkswagen Bhubaneswar", description: DESCRIPTION });
}

export default async function AccessoriesPage() {
  const [options, vehicles] = await Promise.all([getFormOptions(), getVehicleSummaries()]);
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Accessories" }]}
        eyebrow="Accessories"
        title="Genuine Volkswagen accessories"
        subtitle="Accessories made for your Volkswagen's exact model, fitted by our service team at Bhanpur. The range differs by model, so ask us what is available for yours."
      >
        <ButtonLink href="#accessories-enquiry" size="lg">Ask about accessories</ButtonLink>
      </PageHero>

      <section className="shell band">
        <SectionHeader eyebrow="The range" title="What you can add" subtitle="Genuine accessories are designed for the model they go on, so they fit properly and are fitted to Volkswagen's specifications." />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {KINDS.map((k) => (
            <article key={k.title} className="border border-hairline p-7">
              <k.icon className="size-7 text-vw-cyan-deep" aria-hidden />
              <h3 className="h-title mt-4 text-vw-blue">{k.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{k.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="band bg-mist">
        <div className="shell">
          <SectionHeader eyebrow="By model" title="Choose your Volkswagen" subtitle="Ask about accessories for your model, or for the new Volkswagen you are buying, so they can be fitted before delivery." />
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {vehicles.map((v) => (
              <li key={v.slug}>
                <Link href={`/cars/${v.slug}`} className="flex items-center justify-between bg-white px-4 py-3 text-sm transition-colors hover:text-vw-cyan-deep">
                  {v.name} <span aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <EnquiryBand
        id="accessories-enquiry"
        eyebrow="Accessories enquiry"
        title="Ask for accessories and prices"
        text="Tell us your model and what you are looking for. Our team will call with the genuine accessories available, prices and a fitting appointment."
        form={{
          enquiryType: "accessories",
          formId: "accessories-page",
          options,
          fields: ["vehicle", "location", "message"],
          openMessage: true,
          messagePlaceholder: "What are you looking for? For example seat covers or mud flaps",
          submitLabel: "Send Enquiry",
        }}
      />

      <RelatedLinks
        links={[
          { href: "/service", label: "Book a service", text: "Have accessories fitted during your next service visit." },
          { href: "/insurance", label: "Car insurance", text: "Renewal quotes and help after an accident." },
          { href: "/locations", label: "Find us", text: "Addresses, hours and directions for our showroom and service centre." },
        ]}
      />

      <JsonLd data={serviceJsonLd({ name: "Genuine Volkswagen accessories and fitting", serviceType: "Car accessories fitting", path: "/accessories", description: DESCRIPTION })} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Accessories", path: "/accessories" }])} />
    </>
  );
}
