import { desc } from "drizzle-orm";
import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import type { ReactNode } from "react";
import { FaqList } from "@/components/content/faq-list";
import { Checklists, EnquiryBand, FaqSection, RelatedLinks, Steps } from "@/components/content/landing";
import { LocationCard } from "@/components/content/location-card";
import { OfferCard } from "@/components/content/offer-card";
import { PostCard } from "@/components/content/post-card";
import { Hero, type HeroSlide } from "@/components/home/hero";
import { FloatingCtas } from "@/components/site/floating-ctas";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { Logo } from "@/components/site/logo";
import { ArrowLink } from "@/components/ui/arrow";
import { ButtonLink } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { Breadcrumbs, Kicker, PageHero, SectionHeader } from "@/components/ui/section";
import { VehicleActionBar } from "@/components/vehicle/action-bar";
import { CarArt } from "@/components/vehicle/car-art";
import { Catalogue } from "@/components/vehicle/catalogue";
import { Compare } from "@/components/vehicle/compare";
import { Gallery } from "@/components/vehicle/gallery";
import { HelpChoosing } from "@/components/vehicle/help-choosing";
import { SectionNav } from "@/components/vehicle/section-nav";
import { PriceTag, VehicleCard } from "@/components/vehicle/vehicle-card";
import { VehicleImage } from "@/components/vehicle/vehicle-image";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { buildCompareValues } from "@/lib/compare";
import {
  getActiveBanners,
  getFormOptions,
  getHomepageSettings,
  getLiveOffers,
  getLocations,
  getPosts,
  getSiteSettings,
  getVehicles,
  getVehicleSummaries,
} from "@/lib/data/public";

/**
 * Component preview for design review: every shared component rendered with the seeded data. Not linked from the
 * site, not in the sitemap and marked noindex.
 */
export const metadata: Metadata = {
  title: "Component preview",
  robots: { index: false, follow: false },
};

/** The newest offer in the database, live or not, so the offer card can be reviewed before any offer is published. */
async function getPreviewOffer() {
  "use cache";
  cacheLife("content");
  cacheTag("offers");
  const [row] = await db.select().from(offers).orderBy(desc(offers.id)).limit(1);
  return row ?? null;
}

/** Same as the site layout: the footer prints the current year, so it renders inside a cache boundary. */
async function PreviewFooter() {
  "use cache";
  cacheLife("content");
  cacheTag("vehicles", "settings", "locations");
  const [site, vehicles, locations] = await Promise.all([getSiteSettings(), getVehicleSummaries(), getLocations()]);
  return <Footer site={site} vehicles={vehicles} locations={locations} />;
}

const NAV = [
  { id: "tokens", label: "Tokens" },
  { id: "type", label: "Type" },
  { id: "buttons", label: "Buttons" },
  { id: "headers", label: "Section headers" },
  { id: "vehicles", label: "Vehicles" },
  { id: "catalogue", label: "Catalogue" },
  { id: "compare", label: "Compare" },
  { id: "gallery", label: "Gallery" },
  { id: "content", label: "Content" },
  { id: "landing", label: "Landing blocks" },
];

const SWATCHES = [
  ["vw-blue", "#001e50", "bg-vw-blue"],
  ["vw-blue-soft", "#1c3a6e", "bg-vw-blue-soft"],
  ["vw-cyan", "#00b0f0", "bg-vw-cyan"],
  ["vw-cyan-deep", "#0076a8", "bg-vw-cyan-deep"],
  ["ink", "#0a1c33", "bg-ink"],
  ["ink-soft", "#5b6778", "bg-ink-soft"],
  ["ink-faint", "#667080", "bg-ink-faint"],
  ["hairline", "#dfe4ec", "bg-hairline"],
  ["mist", "#f3f5f8", "bg-mist"],
] as const;

function Block({ id, title, note, children, tone = "white" }: { id: string; title: string; note?: string; children: ReactNode; tone?: "white" | "mist" }) {
  return (
    <section id={id} className={tone === "mist" ? "bg-mist" : "bg-white"}>
      <div className="shell band-tight">
        <p className="kicker">Component preview</p>
        <h2 className="h-title mt-3 text-vw-blue">{title}</h2>
        {note && <p className="mt-2 max-w-2xl text-sm text-ink-soft">{note}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

export default async function ComponentPreviewPage() {
  const [site, home, banners, summaries, vehicles, locations, posts, live, draft, options] = await Promise.all([
    getSiteSettings(),
    getHomepageSettings(),
    getActiveBanners(),
    getVehicleSummaries(),
    getVehicles(),
    getLocations(),
    getPosts(3),
    getLiveOffers(),
    getPreviewOffer(),
    getFormOptions(),
  ]);

  const bySlug = new Map(vehicles.map((v) => [v.slug, v]));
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

  const service = { phone: site.servicePhone, whatsapp: site.serviceWhatsappNumber || site.whatsappNumber };
  const workshops = locations.filter((l) => l.type === "workshop").map((l) => ({ slug: l.slug, name: l.name, phone: l.phone, whatsapp: l.whatsapp }));
  const lead = vehicles[0];
  const noPrice = summaries[0] ? { ...summaries[0], startingPrice: null } : null;
  const compareRows = vehicles.map((v) => ({
    slug: v.slug,
    name: v.name,
    silhouette: v.silhouette,
    accentColor: v.accentColor,
    isElectric: v.isElectric,
    cardImage: v.cardImage,
    values: buildCompareValues(v),
  }));
  const galleryVehicle = vehicles.find((v) => v.exteriorGallery.length + v.interiorGallery.length > 0);
  const offer = live[0] ?? draft;

  return (
    <>
      <Header
        models={summaries.map((v) => ({ slug: v.slug, shortName: v.shortName, category: v.category }))}
        phone={site.salesPhone}
        logoUrl={site.logoUrl}
        service={service}
        workshops={workshops}
      />
      <main id="main">
        <Hero headline={home.heroHeadline} subline={home.heroSubline} slides={slides} />
        <PageHero
          eyebrow="Page hero, dark"
          title="Component preview"
          subtitle="Every shared component, rendered with the seeded data, for review at phone and desktop widths."
          crumbs={[{ name: "Home", href: "/" }, { name: "Component preview" }]}
        >
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="#vehicles" size="lg">
              Primary on dark
            </ButtonLink>
            <ButtonLink href="#catalogue" variant="outline-light" size="lg">
              Outline light
            </ButtonLink>
          </div>
        </PageHero>
        <PageHero tone="light" eyebrow="Page hero, light" title="White variant with a hairline" subtitle="Used where a page opens on content rather than a stage." />

        <SectionNav items={NAV} />
        <div id="model-actions" />

        <Block id="tokens" title="Colour tokens" note="Volkswagen blue carries the brand; cyan marks links and small accents only.">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {SWATCHES.map(([name, hex, cls]) => (
              <li key={name} className="border border-hairline">
                <span className={`block h-20 ${cls}`} />
                <span className="block p-3 text-xs">
                  <span className="block font-medium text-vw-blue">{name}</span>
                  <span className="text-ink-faint">{hex}</span>
                </span>
              </li>
            ))}
          </ul>
        </Block>

        <Block id="type" title="Type scale" note="Outfit at light weights with tight tracking for display, Inter for body. Sizes are fluid clamp() values." tone="mist">
          <div className="space-y-6">
            <p className="h-display text-vw-blue">Display: German engineering</p>
            <p className="h-section text-vw-blue">Headline: Four ways into a Volkswagen</p>
            <p className="h-title text-vw-blue">Title: Volkswagen Taigun</p>
            <p className="text-lead font-light text-ink-soft">Lead: sales at Pahal, service at Bhanpur, and a test drive arranged around you.</p>
            <p className="max-w-2xl text-[15px] leading-7">Body: Inter at 15 to 16px for reading text, with ink on white for comfortable contrast.</p>
            <p className="eyebrow text-vw-cyan-deep">Eyebrow and kicker</p>
          </div>
        </Block>

        <Block id="buttons" title="Buttons and links" note="Pills: primary solid, secondary outline that fills on hover, tertiary arrow link.">
          <div className="flex flex-wrap items-center gap-4">
            <ButtonLink href="#buttons">Primary</ButtonLink>
            <ButtonLink href="#buttons" variant="secondary">
              Secondary
            </ButtonLink>
            <ButtonLink href="#buttons" variant="ghost">
              Ghost
            </ButtonLink>
            <ButtonLink href="#buttons" variant="whatsapp">
              WhatsApp
            </ButtonLink>
            <ButtonLink href="#buttons" size="sm">
              Small
            </ButtonLink>
            <ButtonLink href="#buttons" size="lg">
              Large
            </ButtonLink>
            <ArrowLink href="#buttons">Arrow link</ArrowLink>
          </div>
          <div className="stage-dark mt-8 flex flex-wrap items-center gap-4 p-8">
            <ButtonLink href="#buttons">Primary on dark</ButtonLink>
            <ButtonLink href="#buttons" variant="secondary">
              Secondary on dark
            </ButtonLink>
            <ButtonLink href="#buttons" variant="light">
              Light
            </ButtonLink>
            <ButtonLink href="#buttons" variant="outline-light">
              Outline light
            </ButtonLink>
            <ArrowLink href="#buttons">Arrow link on dark</ArrowLink>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-10">
            <Logo tone="dark" />
            <div className="bg-vw-blue p-5">
              <Logo />
            </div>
          </div>
        </Block>

        <Block id="headers" title="Section headers and breadcrumbs" tone="mist">
          <SectionHeader eyebrow="The range" title="Four ways into a Volkswagen" subtitle="Every model sold here runs a turbocharged TSI petrol engine." action={<ArrowLink href="/cars">All models</ArrowLink>} />
          <Breadcrumbs tone="light" items={[{ name: "Home", href: "/" }, { name: "Models", href: "/cars" }, { name: "Taigun" }]} />
          <Kicker>Kicker on its own</Kicker>
          <div className="stage-dark mt-8 p-8">
            <SectionHeader tone="dark" eyebrow="On dark" title="Engine and performance" className="mb-0 sm:mb-0" />
          </div>
          <Reveal className="mt-8 border border-hairline bg-white p-6 text-sm text-ink-soft">Reveal: this block rises and fades in once when scrolled into view.</Reveal>
        </Block>

        <Block id="vehicles" title="Vehicle card, image and price" note="4:3 studio stage, spec strip, and a price line that says Request current price without a verified price.">
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {summaries.slice(0, 2).map((v) => (
              <VehicleCard key={v.slug} v={v} />
            ))}
            {noPrice && <VehicleCard v={{ ...noPrice, isNewLaunch: true }} />}
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {lead && (
              <>
                <VehicleImage vehicle={lead} tone="dark" reflection className="aspect-[16/10]" />
                <div className="grid gap-6">
                  <ul className="grid grid-cols-3 gap-3">
                    {vehicles.slice(0, 6).map((v) => (
                      <li key={v.slug} className="stage flex aspect-[4/3] items-center justify-center border border-hairline p-3">
                        <CarArt silhouette={v.silhouette} accent={v.accentColor} title={`${v.name} illustration`} className="w-full" />
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-10 border border-hairline p-6">
                    <PriceTag v={lead} />
                    {noPrice && <PriceTag v={noPrice} />}
                  </div>
                  <div className="stage-dark p-6">
                    <PriceTag v={lead} tone="dark" size="lg" />
                  </div>
                </div>
              </>
            )}
          </div>
        </Block>

        <section id="catalogue" className="bg-white">
          <div className="shell band-tight">
            <p className="kicker">Component preview</p>
            <h2 className="h-title mt-3 mb-10 text-vw-blue">Catalogue with filters</h2>
            <Catalogue vehicles={summaries} />
          </div>
        </section>

        <HelpChoosing options={options} formId="dev-help" />

        <Block id="compare" title="Compare table" note="Starts with the first two models when the page passes no valid slugs.">
          <Compare rows={compareRows} initial={[]} />
        </Block>

        <Block id="gallery" title="Gallery" tone="mist">
          {galleryVehicle ? (
            <Gallery exterior={galleryVehicle.exteriorGallery} interior={galleryVehicle.interiorGallery} name={galleryVehicle.name} />
          ) : (
            <p className="text-sm text-ink-soft">No vehicle has gallery photos in the database yet. The gallery renders once photos are added in the admin.</p>
          )}
        </Block>

        <Block id="content" title="Content cards and FAQs" note={live.length ? undefined : "No offer is live, so the newest seeded offer is shown here as a draft. It does not appear on the public site."}>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {offer && <OfferCard o={offer} />}
            {locations.map((l) => (
              <LocationCard key={l.slug} l={l} fallbackPhone={l.type === "workshop" ? site.servicePhone : site.salesPhone} />
            ))}
          </div>
          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {posts.map((p) => (
              <PostCard key={p.slug} p={p} />
            ))}
          </div>
          {lead && lead.faqs.length > 0 && (
            <div className="mt-12">
              <FaqList faqs={lead.faqs.slice(0, 3)} />
            </div>
          )}
        </Block>

        <div id="landing">
          <Steps
            eyebrow="How it works"
            title="Steps block"
            steps={[
              { title: "Choose", text: "Pick a model and a variant." },
              { title: "Drive", text: "Book a test drive at the showroom or at home." },
              { title: "Finance", text: "Compare loan options with our finance desk." },
              { title: "Deliver", text: "Collect your car at Pahal." },
            ]}
          />
          <Checklists
            eyebrow="Checklists"
            title="Checklists block"
            lists={[
              { title: "Bring with you", items: ["Driving licence", "Address proof"] },
              { title: "We arrange", items: ["Insurance quote", "Registration paperwork"] },
            ]}
          />
          {lead && <FaqSection title="FAQ section block" faqs={lead.faqs.slice(0, 4)} id="dev-faqs" />}
          <RelatedLinks
            links={[
              { href: "/finance", label: "Finance", text: "EMI calculator and car loans" },
              { href: "/service", label: "Service", text: "Book a service at Bhanpur" },
              { href: "/test-drive", label: "Test drive", text: "At the showroom or at home" },
            ]}
          />
          <EnquiryBand
            id="enquire"
            eyebrow="Enquiry band"
            title="Talk to our team"
            text="The dark enquiry band with a lead form, used at the end of buying and ownership pages."
            form={{ enquiryType: "callback", formId: "dev-enquiry", options, fields: ["vehicle", "message"], submitLabel: "Call me back" }}
          />
        </div>
      </main>
      <PreviewFooter />
      {lead && <VehicleActionBar name={lead.name} price={lead.startingPrice} priceLabel={lead.priceLabel} />}
      <FloatingCtas
        phone={site.salesPhone}
        whatsapp={site.whatsappNumber}
        greeting={site.whatsappGreeting}
        models={summaries.map((v) => ({ slug: v.slug, name: v.name }))}
        service={service}
        workshops={workshops}
      />
    </>
  );
}
