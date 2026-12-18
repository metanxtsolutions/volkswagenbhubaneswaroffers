import { BadgeCheck, CalendarCheck, IndianRupee, MapPinned, ShieldCheck, Wrench } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { FaqList } from "@/components/content/faq-list";
import { LocationCard } from "@/components/content/location-card";
import { OfferCard } from "@/components/content/offer-card";
import { PostCard } from "@/components/content/post-card";
import { LeadForm } from "@/components/forms/lead-form";
import { Hero, type HeroSlide } from "@/components/home/hero";
import { JsonLd } from "@/components/json-ld";
import { Arrow } from "@/components/ui/arrow";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { Kicker, SectionHeader } from "@/components/ui/section";
import { PriceTag, VehicleCard } from "@/components/vehicle/vehicle-card";
import { VehicleImage } from "@/components/vehicle/vehicle-image";
import {
  getActiveBanners,
  getFormOptions,
  getHomepageSettings,
  getLiveOffers,
  getLocations,
  getPosts,
  getSiteSettings,
  getTestimonials,
  getVehicles,
  getVehicleSummaries,
} from "@/lib/data/public";
import type { Faq, Location } from "@/db/schema";
import { BRAND } from "@/lib/brand";
import { telHref, whatsappHref } from "@/lib/format";
import { networkCounts } from "@/lib/maps";
import { cityDistance, cityPath } from "@/lib/local";
import { cities } from "@/lib/odisha-cities";
import { buildMetadata, dealerJsonLd, faqJsonLd, websiteJsonLd } from "@/lib/seo";
import type { HomepageSection, SiteSettings } from "@/lib/settings-types";

export async function generateMetadata() {
  return buildMetadata({
    path: "/",
    title: "Volkswagen Bhubaneswar | Authorised Volkswagen Dealer in Odisha",
    description:
      "Authorised Volkswagen dealer in Bhubaneswar: sales showroom at Pahal and service centre at Bhanpur on NH 16. See prices, book a test drive or a service.",
  });
}

export default async function HomePage() {
  const [home, site, banners, vehicles, fullVehicles, offers, locations, posts, testimonials, options] = await Promise.all([
    getHomepageSettings(),
    getSiteSettings(),
    getActiveBanners(),
    getVehicleSummaries(),
    getVehicles(),
    getLiveOffers(),
    getLocations(),
    getPosts(3),
    getTestimonials(),
    getFormOptions(),
  ]);

  const bySlug = new Map(fullVehicles.map((v) => [v.slug, v]));
  const slides: HeroSlide[] = banners.map((b) => {
    const v = b.vehicleSlug ? bySlug.get(b.vehicleSlug) : undefined;
    return {
      id: b.id,
      eyebrow: b.eyebrow,
      title: b.title,
      subtitle: b.subtitle,
      image: b.image,
      mobileImage: b.mobileImage,
      ctaLabel: b.ctaLabel,
      ctaHref: b.ctaHref,
      secondaryCtaLabel: b.secondaryCtaLabel,
      secondaryCtaHref: b.secondaryCtaHref,
      theme: b.theme,
      vehicle: v
        ? { name: v.name, silhouette: v.silhouette, accentColor: v.accentColor, isElectric: v.isElectric, startingPrice: v.startingPrice, priceLabel: v.priceLabel, cardImage: v.cardImage }
        : null,
    };
  });

  const featured = (vehicles.some((v) => v.isFeatured) ? vehicles.filter((v) => v.isFeatured) : vehicles).slice(0, 6);
  const spotlight = vehicles.find((v) => v.isNewLaunch) ?? vehicles.find((v) => v.isFeatured) ?? vehicles[0];
  const spotlightFull = spotlight ? bySlug.get(spotlight.slug) : undefined;
  const showroom = locations.find((l) => l.type !== "workshop");
  const workshop = locations.find((l) => l.type !== "showroom");
  const reach = cities.filter((c) => c.distanceKm > 0).slice(0, 12);
  const faqs = homeFaqs(site, locations, vehicles.map((v) => v.shortName));

  const render: Record<HomepageSection["key"], (s: HomepageSection) => ReactNode> = {
    hero: () => <Hero key="hero" headline={home.heroHeadline} subline={home.heroSubline} slides={slides} />,

    quickActions: () => (
      <section key="quick" className="relative z-10 border-b border-hairline bg-white">
        <div className="shell grid grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/test-drive", icon: CalendarCheck, title: "Book a test drive", text: "Any model, your time" },
            { href: "/offers#enquire", icon: IndianRupee, title: "Get on-road price", text: "Price, offers and finance" },
            { href: "/service#book", icon: Wrench, title: "Book a service", text: workshop ? `Service centre, ${workshop.locality}` : "Maintenance and repairs" },
            { href: "/locations", icon: MapPinned, title: "Find us", text: networkCounts(locations) || "Showroom and service centre" },
          ].map((q, n) => (
            <Link
              key={q.href}
              href={q.href}
              className={`group flex items-center gap-4 py-6 sm:py-8 ${n % 2 ? "pl-4 sm:pl-8" : "pr-4"} ${n > 0 ? "lg:border-l lg:border-hairline lg:pl-8" : ""} ${n > 1 ? "border-t border-hairline lg:border-t-0" : ""}`}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-hairline text-vw-blue transition-colors group-hover:border-vw-blue group-hover:bg-vw-blue group-hover:text-white">
                <q.icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block text-[15px] text-vw-blue">{q.title}</span>
                <span className="hidden text-xs text-ink-faint sm:block">{q.text}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    ),

    featured: (s) =>
      featured.length > 0 && (
        <section key="featured" className="shell band">
          <SectionHeader
            eyebrow={s.eyebrow}
            title={s.title ?? "The Volkswagen range"}
            subtitle={s.subtitle}
            action={<ButtonLink href="/cars" variant="secondary">View all {vehicles.length} models</ButtonLink>}
          />
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {featured.map((v, n) => (
              <Reveal key={v.slug} delay={(n % 3) * 0.08}>
                <VehicleCard v={v} />
              </Reveal>
            ))}
          </div>
        </section>
      ),

    launches: (s) =>
      spotlight && (
        <section key="spotlight" className="stage-dark text-white">
          <div className="grid lg:grid-cols-2">
            <VehicleImage
              vehicle={spotlight}
              src={spotlightFull?.heroImage ?? spotlight.cardImage}
              fit="contain"
              tone="dark"
              alt={`${spotlight.name}, ${spotlight.bodyType}`}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="aspect-[16/10] w-full lg:aspect-auto lg:min-h-[520px]"
            />
            <div className="flex flex-col justify-center px-4 py-12 sm:px-10 lg:px-16 lg:py-20">
              <Kicker tone="dark">{s.eyebrow ?? (spotlight.isNewLaunch ? "New arrival" : "In the spotlight")}</Kicker>
              <h2 className="h-section mt-5 text-white">{spotlight.name}</h2>
              {(spotlight.shortDescription || spotlight.tagline) && <p className="mt-5 max-w-lg text-lead font-light text-white/75">{spotlight.shortDescription || spotlight.tagline}</p>}
              {spotlight.highlights.length > 0 && (
                <ul className="mt-8 grid gap-px border-y border-white/15">
                  {spotlight.highlights.slice(0, 3).map((h) => (
                    <li key={h} className="flex gap-3 border-b border-white/15 py-3 text-[15px] text-white/85 last:border-0">
                      <BadgeCheck className="mt-0.5 size-4 shrink-0 text-vw-cyan" aria-hidden /> {h}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-8">
                <PriceTag v={spotlight} tone="dark" />
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href={`/cars/${spotlight.slug}`} variant="light">Explore the {spotlight.shortName}</ButtonLink>
                <ButtonLink href={`/test-drive?model=${spotlight.slug}`} variant="outline-light">Book a test drive</ButtonLink>
              </div>
            </div>
          </div>
        </section>
      ),

    offers: (s) =>
      offers.length > 0 && (
        <section key="offers" className="shell band">
          <SectionHeader eyebrow={s.eyebrow} title={s.title ?? "Offers live this month"} subtitle={s.subtitle} action={<ButtonLink href="/offers" variant="secondary">All offers</ButtonLink>} />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {offers.slice(0, 3).map((o) => (
              <OfferCard key={o.slug} o={o} />
            ))}
          </div>
        </section>
      ),

    whyUs: (s) => (
      <section key="ownership" className="band bg-mist">
        <div className="shell">
          <SectionHeader eyebrow={s.eyebrow} title={s.title ?? "An authorised dealer, start to finish"} subtitle={s.subtitle} />
          <div className="grid gap-px border border-hairline bg-hairline md:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: BadgeCheck, title: "Authorised Volkswagen dealer", text: `Buy and service your car through ${BRAND.oemCountryName}'s authorised network, with manufacturer-backed warranty.`, href: "/about", cta: "About us" },
              { icon: ShieldCheck, title: "4 years or 1,00,000 km", text: "Volkswagen India's standard warranty, with 3 free services and 4 years of roadside assistance.", href: "/service", cta: "Ownership and service" },
              { icon: IndianRupee, title: "Finance and Volkswagen Secure", text: "Work out your EMI, compare bank loans and ask about the assured buy back plan.", href: "/finance", cta: "EMI calculator" },
              { icon: Wrench, title: workshop ? `Service at ${workshop.locality}` : "Authorised service", text: "Trained technicians, genuine parts and an online booking for your next service.", href: "/service#book", cta: "Book a service" },
            ].map((f) => (
              <div key={f.title} className="flex flex-col bg-white p-7 lg:p-8">
                <f.icon className="size-6 text-vw-cyan-deep" aria-hidden />
                <h3 className="mt-5 text-xl font-light text-vw-blue">{f.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-soft">{f.text}</p>
                <Link href={f.href} className="arrow-link mt-auto pt-6 text-sm">
                  {f.cta} <Arrow />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    ),

    dasWeltAuto: (s) => (
      <section key="dasWeltAuto" className="shell band grid items-center gap-10 lg:grid-cols-2">
        <div>
          <Kicker>{s.eyebrow ?? "Das WeltAuto"}</Kicker>
          <h2 className="h-section mt-5 text-vw-blue">{s.title ?? "Certified pre-owned, without the guesswork"}</h2>
          <p className="mt-5 max-w-xl text-lead font-light text-ink-soft">
            Das WeltAuto is Volkswagen&apos;s certified pre-owned programme. Buy a checked, documented used car, or sell or exchange yours through the authorised network.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          <ButtonLink href="/used-cars">Explore Das WeltAuto</ButtonLink>
          <ButtonLink href="/exchange" variant="secondary">Value my car</ButtonLink>
        </div>
      </section>
    ),

    locations: (s) =>
      locations.length > 0 && (
        <section key="locations" className="band border-t border-hairline">
          <div className="shell">
            <SectionHeader eyebrow={s.eyebrow} title={s.title ?? "Visit us"} subtitle={s.subtitle} action={<ButtonLink href="/locations" variant="secondary">All locations</ButtonLink>} />
            <div className="grid gap-6 md:grid-cols-2">
              {locations.map((l) => (
                <LocationCard key={l.slug} l={l} fallbackPhone={l.type === "workshop" ? site.servicePhone : site.salesPhone} />
              ))}
            </div>
            {reach.length > 0 && (
              <div className="mt-14 border-t border-hairline pt-10">
                <h3 className="h-title text-vw-blue">Serving buyers across Odisha</h3>
                <p className="mt-3 max-w-2xl text-ink-soft">
                  Buyers from across the state choose {BRAND.name}. See the distance to our {showroom?.locality ?? "Bhubaneswar"} showroom and what to expect from your town.
                </p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {reach.map((c) => (
                    <li key={c.slug}>
                      <Link href={cityPath(c.slug)} className="inline-flex rounded-full border border-hairline px-4 py-2 text-sm text-vw-blue transition-colors hover:border-vw-blue" title={cityDistance(c)}>
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      ),

    testDrive: (s) => (
      <section key="testdrive" className="band bg-mist">
        <div className="shell grid gap-12 lg:grid-cols-2">
          <div>
            <Kicker>{s.eyebrow ?? "Test drive"}</Kicker>
            <h2 className="h-section mt-5 text-vw-blue">{s.title ?? "Book a test drive"}</h2>
            <p className="mt-5 max-w-md text-lead font-light text-ink-soft">Choose your Volkswagen and a time that works. Our team calls to confirm and has the car ready. It takes under a minute.</p>
            <ul className="mt-8 space-y-4 text-[15px] text-ink">
              {["Every current Volkswagen model", "Weekday or weekend slots", "A confirmation call from our sales team"].map((t) => (
                <li key={t} className="flex gap-3">
                  <BadgeCheck className="size-5 text-vw-cyan-deep" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="border border-hairline bg-white p-6 sm:p-8">
            <LeadForm enquiryType="test_drive" formId="home-td" options={options} fields={["vehicle", "location", "date", "time"]} locationFilter="showroom" submitLabel="Book test drive" />
          </div>
        </div>
      </section>
    ),

    testimonials: (s) =>
      testimonials.length > 0 && (
        <section key="testimonials" id="reviews" className="shell band">
          <SectionHeader eyebrow={s.eyebrow} title={s.title ?? "What our customers say"} subtitle={s.subtitle} />
          <div className="grid gap-px border border-hairline bg-hairline md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.id} className="flex h-full flex-col bg-white p-7">
                {t.rating && (
                  <p className="tracking-[0.2em] text-vw-cyan-deep" aria-label={`${t.rating} out of 5`}>
                    {"★".repeat(t.rating)}
                    <span className="text-hairline">{"★".repeat(5 - t.rating)}</span>
                  </p>
                )}
                <blockquote className="mt-4 flex-1 text-[15px] leading-7 font-light text-ink">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-6 border-t border-hairline pt-4 text-sm">
                  <span className="text-vw-blue">{t.customerName}</span>
                  <span className="text-ink-faint">{[t.vehicle, t.locality].filter(Boolean).map((x) => `, ${x}`)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ),

    news: (s) =>
      posts.length > 0 && (
        <section key="news" className="band border-t border-hairline">
          <div className="shell">
            <SectionHeader eyebrow={s.eyebrow} title={s.title ?? "News"} subtitle={s.subtitle} action={<ButtonLink href="/news" variant="secondary">All news</ButtonLink>} />
            <div className="grid gap-10 md:grid-cols-3">
              {posts.map((p) => (
                <PostCard key={p.slug} p={p} />
              ))}
            </div>
          </div>
        </section>
      ),

    contact: (s) => (
      <div key="contact">
        <section id="callback" className="stage-dark band text-white">
          <div className="shell grid gap-12 lg:grid-cols-2">
            <div>
              <Kicker tone="dark">{s.eyebrow ?? "Talk to us"}</Kicker>
              <h2 className="h-section mt-5 text-white">{s.title ?? "Have a question? We will call you back."}</h2>
              <p className="mt-5 max-w-md text-lead font-light text-white/75">Ask about prices, availability, finance, exchange or servicing. Leave your number and we call you.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {site.salesPhone && <ButtonLink href={telHref(site.salesPhone)} variant="light">Call {site.salesPhone}</ButtonLink>}
                {site.whatsappNumber && <ButtonLink href={whatsappHref(site.whatsappNumber, site.whatsappGreeting)} variant="whatsapp">WhatsApp us</ButtonLink>}
              </div>
            </div>
            <div className="border border-white/15 p-6 sm:p-8">
              <LeadForm enquiryType="callback" formId="home-callback" options={options} fields={["vehicle", "message"]} submitLabel="Request a callback" tone="dark" />
            </div>
          </div>
        </section>
        <section id="faqs" className="shell band">
          <SectionHeader eyebrow="FAQs" title={`Buying from ${BRAND.name}`} action={<ButtonLink href="/faq" variant="secondary">All FAQs</ButtonLink>} />
          <FaqList faqs={faqs} />
        </section>
      </div>
    ),
  };

  return (
    <>
      {home.sections.filter((s) => s.enabled).map((s) => render[s.key]?.(s))}
      <JsonLd data={dealerJsonLd(site, locations)} />
      <JsonLd data={websiteJsonLd(site)} />
      {home.sections.some((s) => s.key === "contact" && s.enabled) && <JsonLd data={faqJsonLd(faqs)} />}
    </>
  );
}

/** Homepage questions, built only from the live settings, centres and catalogue so nothing is invented. */
function homeFaqs(site: SiteSettings, locations: Location[], models: string[]): Faq[] {
  const showroom = locations.find((l) => l.type !== "workshop");
  const workshop = locations.find((l) => l.type !== "showroom");
  const list = models.length > 1 ? `${models.slice(0, -1).join(", ")} and ${models.at(-1)}` : models.join("");
  const contact = [site.salesPhone && `sales on ${site.salesPhone}`, site.servicePhone && `service on ${site.servicePhone}`].filter(Boolean).join(" and ");
  return [
    {
      q: `Is ${BRAND.name} an authorised Volkswagen dealer?`,
      a: `Yes. ${BRAND.name} is an authorised ${BRAND.oemCountryName} dealer${showroom ? `, with a sales showroom at ${showroom.locality}` : ""}${workshop ? ` and a service centre at ${workshop.locality}` : ""} in Bhubaneswar.`,
    },
    {
      q: "Which Volkswagen cars can I buy here?",
      a: `Every current Volkswagen sold in India: the ${list}. Each model page shows engines, features, safety and the official ex-showroom starting price where it has been verified.`,
    },
    {
      q: "Are the prices on this website on-road prices?",
      a: `No. They are ex-showroom starting prices as published by ${BRAND.oemCountryName}, with the date we checked them. The on-road price in Odisha adds road tax, registration and insurance and depends on the variant, so ask us for the figure on the version you want.`,
    },
    {
      q: "How do I book a test drive?",
      a: "Pick a model and a preferred date and time on the test drive page, or use the form on any model page. Our team calls to confirm the slot and the demo car.",
    },
    {
      q: `How can I contact ${BRAND.name}?`,
      a: `Call ${contact || "us"}, message us on WhatsApp${site.salesEmail ? `, or email ${site.salesEmail}` : ""}. You can also leave your number on any page and we call you back.`,
    },
  ];
}
