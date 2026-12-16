import { Phone } from "lucide-react";
import type { ReactNode } from "react";
import { EnquiryBand, FaqSection, RelatedLinks } from "@/components/content/landing";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero } from "@/components/ui/section";
import type { Faq } from "@/db/schema";
import { getFormOptions, getLocations, getSiteSettings } from "@/lib/data/public";
import { telHref } from "@/lib/format";
import { breadcrumbJsonLd, faqJsonLd, serviceJsonLd } from "@/lib/seo";

/** When the service pages' content was last reviewed. Shown on the page and sent as dateModified. */
export const SERVICE_CONTENT_UPDATED = "2026-12-16";
const UPDATED_LABEL = new Date(`${SERVICE_CONTENT_UPDATED}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export type SubpageSection = { heading: string; body: ReactNode };

/**
 * One after-sales sub-page, on the template in the OSL after-sales SEO plan: an answer-first opening, question
 * headings, an ordered list of steps (never HowTo markup), a booking form, FAQs whose markup matches the visible
 * text, a visible last-updated date and a link back up to the service hub.
 */
export async function ServiceSubpage({
  path,
  crumb,
  eyebrow,
  title,
  answer,
  sections,
  steps,
  faqs,
  schema,
  related,
}: {
  path: string;
  crumb: string;
  eyebrow: string;
  title: string;
  /** The opening paragraph: answers the page's main question directly, in 40 to 60 words. */
  answer: string;
  sections: SubpageSection[];
  steps: { title: string; text: string }[];
  faqs: Faq[];
  schema: { name: string; serviceType: string };
  related: { href: string; label: string; text: string }[];
}) {
  const [options, locations, site] = await Promise.all([getFormOptions(), getLocations(), getSiteSettings()]);
  const workshop = locations.find((l) => l.type !== "showroom");
  const phone = workshop?.phone || site.servicePhone;
  return (
    <>
      <PageHero crumbs={[{ name: "Home", href: "/" }, { name: "Service", href: "/service" }, { name: crumb }]} eyebrow={eyebrow} title={title} subtitle={answer}>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="#book" size="lg">Book a service</ButtonLink>
          {phone && (
            <ButtonLink href={telHref(phone)} variant="outline-light" size="lg">
              <Phone className="size-4" aria-hidden /> Call service: {phone}
            </ButtonLink>
          )}
        </div>
      </PageHero>

      <div className="shell band">
        <div className="max-w-3xl space-y-12">
          {sections.map((s) => (
            <section key={s.heading}>
              <h2 className="h-title text-vw-blue">{s.heading}</h2>
              <div className="mt-4 space-y-4 leading-7 text-ink-soft [&_li]:flex [&_li]:gap-3 [&_ul]:space-y-2.5">{s.body}</div>
            </section>
          ))}
          <section>
            <h2 className="h-title text-vw-blue">How it works</h2>
            <ol className="mt-6 grid gap-px border border-hairline bg-hairline sm:grid-cols-2">
              {steps.map((st, i) => (
                <li key={st.title} className="bg-white p-6">
                  <p className="font-display text-sm font-light text-vw-cyan-deep">0{i + 1}</p>
                  <h3 className="mt-3 text-lg text-vw-blue">{st.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">{st.text}</p>
                </li>
              ))}
            </ol>
          </section>
          <p className="text-sm text-ink-faint">
            Last updated {UPDATED_LABEL}. Warranty, roadside assistance and package terms are set by Volkswagen India; your owner&apos;s documents have the terms for your car.
          </p>
        </div>
      </div>

      <EnquiryBand
        id="book"
        eyebrow="Book a service"
        title={workshop ? `Book at ${workshop.name}` : "Book a service"}
        text="Tell us your model, registration number and the work needed. Our service advisor will call to confirm the slot."
        form={{
          enquiryType: "service",
          formId: `service-${path.split("/").pop()}`,
          options,
          fields: ["vehicle", "location", "registration", "serviceType", "date", "message"],
          locationFilter: "workshop",
          submitLabel: "Book Service",
        }}
      />

      <FaqSection title="Questions owners ask" faqs={faqs} />
      <RelatedLinks links={related} />

      <JsonLd data={serviceJsonLd({ ...schema, path, description: answer, dateModified: SERVICE_CONTENT_UPDATED })} />
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Service", path: "/service" },
          { name: crumb, path },
        ])}
      />
    </>
  );
}

/** A short list with the cyan rule used for points across the site. */
export function Points({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((t) => (
        <li key={t}>
          <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-vw-cyan-deep" />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}
