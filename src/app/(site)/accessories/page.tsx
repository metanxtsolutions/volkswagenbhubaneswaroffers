import { Armchair, Package, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { EnquiryBand, RelatedLinks } from "@/components/content/landing";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero, SectionHeader } from "@/components/ui/section";
import { getFormOptions, getVehicleSummaries } from "@/lib/data/public";
import { breadcrumbJsonLd, buildMetadata, serviceJsonLd } from "@/lib/seo";

const DESCRIPTION =
  "Genuine TATA accessories for your car or Tata.ev, fitted at OSL Future workshops in Kolkata, North 24 Parganas and Hooghly. Ask for prices by model.";

const KINDS = [
  { icon: ShieldCheck, title: "Protection", text: "Accessories that guard the paint, underbody and cabin against everyday wear." },
  { icon: Armchair, title: "Comfort & interior", text: "Seat covers, mats and other interior accessories made for your model's cabin." },
  { icon: Sparkles, title: "Styling", text: "Exterior and interior styling pieces designed to match your TATA." },
  { icon: Package, title: "Utility", text: "Storage and convenience accessories for daily use and long drives." },
];

export async function generateMetadata() {
  return buildMetadata({ path: "/accessories", title: "Genuine TATA Accessories in Kolkata | OSL Future", description: DESCRIPTION });
}

export default async function AccessoriesPage() {
  const [options, vehicles] = await Promise.all([getFormOptions(), getVehicleSummaries()]);
  return (
    <>
      <PageHero
        eyebrow="Accessories"
        title="Genuine TATA accessories"
        subtitle="Accessories made for your TATA's exact model, fitted by our service team at any OSL Future workshop. The range differs by model, so ask us what is available for yours."
      >
        <ButtonLink href="#accessories-enquiry" size="lg">Ask about accessories</ButtonLink>
      </PageHero>

      <section className="container-x py-16 sm:py-24">
        <SectionHeader eyebrow="The range" title="What you can add" subtitle="Genuine accessories are designed for the model they go on, so they fit properly and are fitted to TATA Motors' specifications." />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {KINDS.map((k) => (
            <article key={k.title} className="rounded-[var(--radius-card)] border border-line p-7">
              <k.icon className="size-7 text-tata" aria-hidden />
              <h3 className="mt-4 text-xl font-extrabold">{k.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{k.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-mist py-16 sm:py-24">
        <div className="container-x">
          <SectionHeader eyebrow="By model" title="Choose your TATA" subtitle="Ask about accessories for your model, or for the new TATA you are buying, so they can be fitted before delivery." />
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {vehicles.map((v) => (
              <li key={v.slug}>
                <Link href={`/cars/${v.slug}`} className="flex items-center justify-between rounded-xl bg-white px-4 py-3 text-sm font-semibold hover:text-tata">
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
          { href: "/locations", label: "Find a workshop", text: "Addresses and directions for every OSL Future workshop." },
        ]}
      />

      <JsonLd data={serviceJsonLd({ name: "Genuine TATA accessories and fitting", serviceType: "Car accessories fitting", path: "/accessories", description: DESCRIPTION })} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Accessories", path: "/accessories" }])} />
    </>
  );
}
