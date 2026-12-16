import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { PageHero } from "@/components/ui/section";
import { getFormOptions, getLocations, getSiteSettings } from "@/lib/data/public";
import { telHref, whatsappHref } from "@/lib/format";
import { embedUrl, fullAddress, LOCATION_TYPE_LABELS } from "@/lib/maps";
import { breadcrumbJsonLd, buildMetadata, dealerJsonLd } from "@/lib/seo";
import { SERVICE_WHATSAPP_MESSAGE } from "@/lib/service-pages";

export async function generateMetadata() {
  return buildMetadata({
    path: "/contact",
    title: "Contact Volkswagen Bhubaneswar | Authorised Volkswagen Dealer, Odisha",
    description:
      "Contact Volkswagen Bhubaneswar: sales +91 89814 46268 at the Pahal showroom, service +91 91471 06210 at the Bhanpur service centre, and WhatsApp.",
  });
}

/** "918981446268" as "+91 89814 46268", the way the phone numbers are shown. */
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
      href: whatsappHref(site.serviceWhatsappNumber, SERVICE_WHATSAPP_MESSAGE),
    },
    site.salesEmail && { icon: Mail, label: "Sales email", value: site.salesEmail, href: `mailto:${site.salesEmail}` },
    site.serviceEmail && { icon: Mail, label: "Service email", value: site.serviceEmail, href: `mailto:${site.serviceEmail}` },
  ].filter(Boolean) as { icon: typeof Phone; label: string; value: string; href: string }[];

  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Contact" }]}
        eyebrow="Contact us"
        title="We're here to help"
        subtitle="New cars, test drives, prices, finance, pre-owned cars or service. Reach us however suits you."
      />
      <section className="shell band grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="space-y-10 lg:col-span-5">
          {channels.length > 0 && (
            <ul className="grid gap-3">
              {channels.map((c) => (
                <li key={c.label}>
                  <a href={c.href} {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex items-center gap-4 border border-hairline p-5 transition-colors hover:border-vw-cyan-deep">
                    <c.icon className="size-5 text-vw-cyan-deep" aria-hidden />
                    <span>
                      <span className="block text-xs text-ink-faint">{c.label}</span>
                      <span className="font-display text-lg text-vw-blue">{c.value}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div>
            <h2 className="kicker">Showroom and service centre</h2>
            <ul className="mt-4 space-y-5">
              {locations.map((l) => (
                <li key={l.slug} className="flex gap-3">
                  <MapPin className="mt-1 size-4 shrink-0 text-vw-cyan-deep" aria-hidden />
                  <div className="text-sm">
                    <Link href={`/locations/${l.slug}`} className="font-display text-vw-blue hover:text-vw-cyan-deep">{l.name}</Link>
                    <span className="ml-2 text-xs text-ink-faint">{LOCATION_TYPE_LABELS[l.type]}</span>
                    <p className="text-ink-soft">{l.addressLine ? fullAddress(l) : `${l.locality}, ${l.city}`}</p>
                    {l.phone && <a href={telHref(l.phone)} className="text-vw-blue hover:underline">{l.phone}</a>}
                    {l.hours.length > 0 && <p className="text-xs text-ink-faint">{l.hours.map((h) => `${h.days}: ${h.hours}`).join(" · ")}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div id="callback" className="scroll-mt-[calc(var(--header-h)+1rem)] lg:col-span-7">
          <div className="border border-hairline p-6 sm:p-10">
            <h2 className="h-title text-vw-blue">Send us a message</h2>
            <p className="mt-1 mb-8 text-sm text-ink-soft">We usually call back during business hours.</p>
            <LeadForm enquiryType="contact" formId="contact-page" options={options} fields={["email", "vehicle", "location", "message"]} openMessage submitLabel="Send Enquiry" />
          </div>
        </div>
      </section>
      {locations[0] && (
        <section className="shell pb-16 sm:pb-24">
          <div className="overflow-hidden border border-hairline">
            <iframe title={`Map: ${locations[0].name}`} src={embedUrl(locations[0])} className="h-[380px] w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        </section>
      )}
      <JsonLd data={dealerJsonLd(site, locations)} />
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }])} />
    </>
  );
}
