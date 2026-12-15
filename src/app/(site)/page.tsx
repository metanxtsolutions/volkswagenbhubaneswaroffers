import { BadgeCheck, BatteryCharging, CarFront, Handshake, IndianRupee, MapPinned, PhoneCall, ShieldCheck, Wrench } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LocationCard } from "@/components/content/location-card";
import { OfferCard } from "@/components/content/offer-card";
import { PostCard } from "@/components/content/post-card";
import { LeadForm } from "@/components/forms/lead-form";
import { Hero, type HeroSlide } from "@/components/home/hero";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeader } from "@/components/ui/section";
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
import { telHref, whatsappHref } from "@/lib/format";
import { networkAreas, networkCounts } from "@/lib/maps";
import { buildMetadata, dealerJsonLd, websiteJsonLd } from "@/lib/seo";
import type { HomepageSection } from "@/lib/settings-types";

export async function generateMetadata() {
  return buildMetadata({
    path: "/",
    title: "TATA Showroom in Kolkata | OSL Future, Authorised Dealer",
    description:
      "Authorised TATA Motors dealer with 5 showrooms and 4 service centres across Kolkata, North 24 Parganas and Hooghly. Explore cars, prices and test drives.",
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
        ? { name: v.name, silhouette: v.silhouette, accentColor: v.accentColor, isElectric: v.isElectric, startingPrice: v.startingPrice, priceLabel: v.priceLabel }
        : null,
    };
  });

  const featured = vehicles.filter((v) => v.isFeatured).slice(0, 6);
  const launches = vehicles.filter((v) => v.isNewLaunch).slice(0, 3);

  const render: Record<HomepageSection["key"], (s: HomepageSection) => ReactNode> = {
    hero: () => <Hero key="hero" headline={home.heroHeadline} subline={home.heroSubline} slides={slides} />,

    quickActions: () => (
      <section key="quick" className="relative z-10 -mt-px border-b border-line bg-white">
        <div className="container-x grid grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/offers#enquire", icon: IndianRupee, title: "Get On-road Price", text: "Today's price, offers & finance" },
            { href: "/service#book", icon: Wrench, title: "Book a Service", text: "Maintenance & repairs" },
            { href: "/contact#callback", icon: PhoneCall, title: "Request a Callback", text: "Prices, finance & exchange" },
            { href: "/locations", icon: MapPinned, title: "Find a Showroom", text: networkCounts(locations) || "Showrooms & workshops" },
          ].map((q, n) => (
            <Link key={q.href} href={q.href} className={`group flex items-center gap-4 py-6 sm:py-8 ${n % 2 ? "pl-4 sm:pl-8" : "pr-4"} ${n > 0 ? "lg:border-l lg:border-line lg:pl-8" : ""}`}>
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tata-soft text-tata transition-colors group-hover:bg-tata group-hover:text-white">
                <q.icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="font-display block text-[15px] font-bold">{q.title}</span>
                <span className="hidden text-xs text-muted sm:block">{q.text}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    ),

    featured: (s) =>
      featured.length > 0 && (
        <section key="featured" className="container-x py-20 sm:py-28">
          <SectionHeader
            eyebrow={s.eyebrow}
            title={s.title ?? "Featured models"}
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
      launches.length > 0 && (
        <section key="launches" className="bg-mist py-20 sm:py-28">
          <div className="container-x">
            <SectionHeader eyebrow={s.eyebrow} title={s.title ?? "Latest launches"} subtitle={s.subtitle} />
            <div className="grid gap-6 lg:grid-cols-3">
              {launches.map((v, n) => (
                <Reveal key={v.slug} delay={n * 0.08} className={n === 0 ? "lg:col-span-2 lg:row-span-2" : ""}>
                  <Link href={`/cars/${v.slug}`} className={`group relative flex h-full min-h-[380px] flex-col justify-end overflow-hidden rounded-[var(--radius-card)] p-7 text-white ${v.isElectric ? "studio-ev" : "studio-dark"}`}>
                    <VehicleImage
                      vehicle={v}
                      src={v.cardImage}
                      fit="contain"
                      tone="none"
                      alt={`${v.name}, new launch`}
                      className={`absolute inset-x-0 top-2 ${n === 0 ? "h-[66%]" : "h-[55%]"}`}
                      artClassName="transition-transform duration-700 group-hover:scale-[1.04]"
                      sizes="(min-width: 1024px) 50vw, 100vw"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/90 to-transparent" />
                    <div className="relative">
                      <p className="eyebrow text-tata-bright">New · {v.bodyType}</p>
                      <p className={`font-display mt-2 font-extrabold ${n === 0 ? "text-4xl" : "text-2xl"}`}>{v.name}</p>
                      <p className="mt-2 max-w-md text-sm text-white/70">{v.shortDescription}</p>
                      <div className="mt-5 flex items-end justify-between gap-4">
                        <PriceTag v={v} tone="dark" />
                        <span className="font-display text-sm font-bold">Explore →</span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      ),

    offers: (s) => (
      <section key="offers" className="container-x py-20 sm:py-28">
        <SectionHeader eyebrow={s.eyebrow} title={s.title ?? "Offers"} subtitle={s.subtitle} action={offers.length > 0 && <ButtonLink href="/offers" variant="secondary">All offers</ButtonLink>} />
        {offers.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {offers.slice(0, 3).map((o) => (
              <OfferCard key={o.slug} o={o} />
            ))}
          </div>
        ) : (
          <div className="grid items-center gap-8 rounded-[var(--radius-card)] studio-dark p-8 text-white sm:p-12 lg:grid-cols-2">
            <div>
              <p className="eyebrow text-tata-bright">This month at OSL Future</p>
              <p className="font-display mt-3 text-3xl font-extrabold">Ask us about current benefits</p>
              <p className="mt-3 text-white/70">
                Exchange, finance and corporate schemes change often. We only publish offers that have been verified, so tell us the model you like and we&apos;ll share today&apos;s benefits.
              </p>
            </div>
            <LeadForm enquiryType="offer" formId="home-offers" options={options} fields={["vehicle"]} submitLabel="Get current offers" tone="dark" />
          </div>
        )}
      </section>
    ),

    whyUs: (s) => (
      <section key="why" className="studio-dark py-20 text-white sm:py-28">
        <div className="container-x">
          <SectionHeader tone="dark" eyebrow={s.eyebrow} title={s.title ?? "Why choose us"} subtitle={s.subtitle} />
          <div className="grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: BadgeCheck, title: "Authorised TATA Motors dealer", text: "Buy and service your TATA through an authorised dealership, with manufacturer-backed warranty and support." },
              { icon: CarFront, title: "The complete line-up", text: `All ${vehicles.length} current TATA and Tata.ev passenger models in one place, from hatchbacks to flagship SUVs.` },
              { icon: BatteryCharging, title: "Tata.ev guidance", text: "Help with range, charging at home and on the road, and battery warranty terms before you decide." },
              { icon: Handshake, title: "Finance & exchange help", text: "Get your current car evaluated and compare finance options during one conversation." },
              { icon: Wrench, title: "Showrooms + workshops", text: `${locations.length} OSL Future locations across ${networkAreas(locations)} for sales and after-sales.` },
              { icon: ShieldCheck, title: "Transparent information", text: "Prices and specifications come from TATA Motors' own published information, with sources and dates." },
            ].map((f) => (
              <div key={f.title} className="bg-ink p-8">
                <f.icon className="size-7 text-tata-bright" aria-hidden />
                <h3 className="mt-5 text-xl font-extrabold">{f.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/60">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    ),

    dasWeltAuto: (s) => (
      <section key="dasWeltAuto" className="py-20 sm:py-28">
        <div className="container-x">
          <p className="eyebrow">{s.eyebrow}</p>
          <h2 className="h-section mt-3">{s.title ?? "Das WeltAuto certified pre-owned"}</h2>
          <p className="mt-4 max-w-xl">Every certified car passes a multi-point inspection and carries a warranty through the authorised network.</p>
          <div className="mt-6">
            <ButtonLink href="/used-cars">Explore Das WeltAuto</ButtonLink>
          </div>
        </div>
      </section>
    ),

    locations: (s) => {
      // Showrooms get full cards; the workshops share one card so the section stays two rows tall.
      const showrooms = locations.filter((l) => l.type !== "workshop");
      const workshops = locations.filter((l) => l.type === "workshop");
      return (
        locations.length > 0 && (
          <section key="locations" className="container-x py-20 sm:py-28">
            <SectionHeader eyebrow={s.eyebrow} title={s.title ?? "Locations"} subtitle={s.subtitle} action={<ButtonLink href="/locations" variant="secondary">All {locations.length} locations</ButtonLink>} />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {showrooms.map((l) => (
                <LocationCard key={l.slug} l={l} fallbackPhone={site.salesPhone} />
              ))}
              {workshops.length > 0 && (
                <article className="studio-dark flex h-full flex-col rounded-[var(--radius-card)] p-6 text-white sm:p-7">
                  <span className="w-fit rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold tracking-[0.14em] uppercase">Service</span>
                  <h3 className="mt-4 text-2xl font-extrabold">{workshops.length} service workshops</h3>
                  <ul className="mt-5 space-y-3 text-sm">
                    {workshops.map((w) => {
                      const place = w.name.replace(/^TATA Workshop, /, "");
                      return (
                        <li key={w.slug}>
                          <Link href={`/locations/${w.slug}`} className="flex items-start gap-3 text-white/85 hover:text-white">
                            <Wrench className="mt-0.5 size-4 shrink-0 text-tata-bright" aria-hidden />
                            <span>
                              {place} <span className="text-white/50">· {w.locality && w.locality !== place ? w.locality : w.city}</span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  {site.servicePhone && (
                    <a href={telHref(site.servicePhone)} className="mt-5 flex items-center gap-3 text-sm font-semibold hover:underline">
                      <PhoneCall className="size-4 text-tata-bright" aria-hidden /> Service: {site.servicePhone}
                    </a>
                  )}
                  <div className="mt-auto pt-6">
                    <ButtonLink href="/service#book" variant="light" size="sm">Book a Service</ButtonLink>
                  </div>
                </article>
              )}
            </div>
          </section>
        )
      );
    },

    testDrive: (s) => (
      <section key="testdrive" className="bg-mist py-20 sm:py-28">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow text-tata">{s.eyebrow}</p>
            <h2 className="h-section mt-3">{s.title ?? "Book a test drive"}</h2>
            <p className="mt-4 max-w-md text-muted">Choose your TATA, pick a time that works, and our team will have it ready. It takes under a minute.</p>
            <ul className="mt-8 space-y-4 text-[15px]">
              {["Every current TATA and Tata.ev model", "Weekday or weekend slots", "Confirmation call from our sales team"].map((t) => (
                <li key={t} className="flex gap-3"><BadgeCheck className="size-5 text-tata" aria-hidden /> {t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
            <LeadForm enquiryType="test_drive" formId="home-td" options={options} fields={["vehicle", "location", "date", "time"]} locationFilter="showroom" submitLabel="Book Test Drive" />
          </div>
        </div>
      </section>
    ),

    testimonials: (s) =>
      testimonials.length > 0 && (
        <section key="testimonials" className="container-x py-20 sm:py-28">
          <SectionHeader eyebrow={s.eyebrow} title={s.title ?? "Testimonials"} subtitle={s.subtitle} />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t) => (
              <figure key={t.id} className="flex h-full flex-col rounded-[var(--radius-card)] border border-line p-7">
                {t.rating && <p className="text-tata" aria-label={`${t.rating} out of 5`}>{"★".repeat(t.rating)}<span className="text-line">{"★".repeat(5 - t.rating)}</span></p>}
                <blockquote className="mt-4 flex-1 text-[15px] leading-7 text-ink/80">&ldquo;{t.quote}&rdquo;</blockquote>
                <figcaption className="mt-6 border-t border-line pt-4 text-sm">
                  <strong className="font-display">{t.customerName}</strong>
                  <span className="text-muted">{[t.vehicle, t.locality].filter(Boolean).map((x) => ` · ${x}`)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ),

    news: (s) =>
      posts.length > 0 && (
        <section key="news" className="border-t border-line py-20 sm:py-28">
          <div className="container-x">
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
      <section key="contact" id="callback" className="studio-dark py-20 text-white sm:py-28">
        <div className="container-x grid gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow text-tata-bright">{s.eyebrow}</p>
            <h2 className="h-section mt-3">{s.title ?? "Contact us"}</h2>
            <p className="mt-4 max-w-md text-white/70">Ask about prices, availability, finance, exchange or servicing. Leave your number and we&apos;ll call you.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {site.salesPhone && <ButtonLink href={telHref(site.salesPhone)} variant="light">Call {site.salesPhone}</ButtonLink>}
              {site.whatsappNumber && <ButtonLink href={whatsappHref(site.whatsappNumber, site.whatsappGreeting)} variant="whatsapp">WhatsApp us</ButtonLink>}
              <ButtonLink href="/contact" variant="outline-light">Contact page</ButtonLink>
            </div>
          </div>
          <div className="rounded-[var(--radius-card)] border border-white/10 bg-white/[0.04] p-6 sm:p-8">
            <LeadForm enquiryType="callback" formId="home-callback" options={options} fields={["vehicle", "message"]} submitLabel="Request a Callback" tone="dark" />
          </div>
        </div>
      </section>
    ),
  };

  return (
    <>
      {home.sections.filter((s) => s.enabled).map((s) => render[s.key]?.(s))}
      <JsonLd data={dealerJsonLd(site, locations)} />
      <JsonLd data={websiteJsonLd(site)} />
    </>
  );
}
