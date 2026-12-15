import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { PageHero } from "@/components/ui/section";
import { getFormOptions, getLocations, getSiteSettings } from "@/lib/data/public";
import { telHref, whatsappHref } from "@/lib/format";
import { embedUrl, fullAddress, LOCATION_TYPE_LABELS } from "@/lib/maps";
import { buildMetadata, dealerJsonLd } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/contact",
    title: "Contact TATA OSL Future | TATA Car Dealer in Kolkata",
    description:
      "Contact TATA OSL Future: sales +91 91474 16536, service +91 91477 67545, WhatsApp and email, with showrooms across Kolkata and Hooghly.",
  });
}

/** "919147416536" as "+91 91474 16536", the way the phone numbers are shown. */
const waNumber = (n: string) => {
  const d = n.replace(/\D/g, "").slice(-10);
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
};

export default async function ContactPage() {
  const [site, locations, options] = await Promise.all([getSiteSettings(), getLocations(), getFormOptions()]);
  const channels = [
    site.salesPhone && { icon: Phone, label: "Sales", value: site.salesPhone, href: telHref(site.salesPhone) },
    site.servicePhone && { icon: Phone, label: "Service", value: site.servicePhone, href: telHref(site.servicePhone) },
    site.whatsappNumber && { icon: MessageCircle, label: "Sales WhatsApp", value: waNumber(site.whatsappNumber), href: whatsappHref(site.whatsappNumber, site.whatsappGreeting) },
    site.serviceWhatsappNumber && {
      icon: MessageCircle,
      label: "Service WhatsApp",
      value: waNumber(site.serviceWhatsappNumber),
      href: whatsappHref(site.serviceWhatsappNumber, "Hello OSL Future, I'd like to book a service for my TATA car."),
    },
    site.salesEmail && { icon: Mail, label: "Sales email", value: site.salesEmail, href: `mailto:${site.salesEmail}` },
    site.serviceEmail && { icon: Mail, label: "Service email", value: site.serviceEmail, href: `mailto:${site.serviceEmail}` },
  ].filter(Boolean) as { icon: typeof Phone; label: string; value: string; href: string }[];

  return (
    <>
      <PageHero eyebrow="Contact us" title="We're here to help" subtitle="New cars, test drives, prices, finance or service. Reach us however suits you." />
      <section className="container-x grid gap-12 py-14 sm:py-20 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-5">
          {channels.length > 0 && (
            <ul className="grid gap-3">
              {channels.map((c) => (
                <li key={c.label}>
                  <a href={c.href} {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex items-center gap-4 rounded-2xl border border-line p-5 transition-colors hover:border-tata">
                    <c.icon className="size-5 text-tata" aria-hidden />
                    <span>
                      <span className="block text-xs text-muted">{c.label}</span>
                      <span className="font-display font-bold">{c.value}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div>
            <h2 className="eyebrow text-ink">Showrooms & workshops</h2>
            <ul className="mt-4 space-y-5">
              {locations.map((l) => (
                <li key={l.slug} className="flex gap-3">
                  <MapPin className="mt-1 size-4 shrink-0 text-tata" aria-hidden />
                  <div className="text-sm">
                    <Link href={`/locations/${l.slug}`} className="font-display font-bold hover:text-tata">{l.name}</Link>
                    <span className="ml-2 text-xs text-muted">{LOCATION_TYPE_LABELS[l.type]}</span>
                    <p className="text-muted">{l.addressLine ? fullAddress(l) : `${l.locality}, ${l.city}`}</p>
                    {l.phone && <a href={telHref(l.phone)} className="font-semibold">{l.phone}</a>}
                    {l.hours.length > 0 && <p className="text-xs text-muted">{l.hours.map((h) => `${h.days}: ${h.hours}`).join(" · ")}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div id="callback" className="lg:col-span-7">
          <div className="rounded-[var(--radius-card)] border border-line p-6 shadow-[var(--shadow-card)] sm:p-10">
            <h2 className="text-2xl font-extrabold">Send us a message</h2>
            <p className="mt-1 mb-8 text-sm text-muted">We usually call back during business hours.</p>
            <LeadForm enquiryType="contact" formId="contact-page" options={options} fields={["email", "vehicle", "location", "message"]} openMessage submitLabel="Send Enquiry" />
          </div>
        </div>
      </section>
      {locations[0] && (
        <section className="container-x pb-20">
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-line">
            <iframe title={`Map: ${locations[0].name}`} src={embedUrl(locations[0])} className="h-[380px] w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </section>
      )}
      <JsonLd data={dealerJsonLd(site, locations)} />
    </>
  );
}
