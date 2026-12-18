import { Camera, Check, Cpu, Gauge, ShieldCheck, Users, Zap } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/content/faq-list";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { Arrow } from "@/components/ui/arrow";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs, Kicker, SectionHeader } from "@/components/ui/section";
import { Gallery } from "@/components/vehicle/gallery";
import { VehicleActionBar } from "@/components/vehicle/action-bar";
import { SectionNav } from "@/components/vehicle/section-nav";
import { PriceTag, VehicleCard } from "@/components/vehicle/vehicle-card";
import { VehicleImage } from "@/components/vehicle/vehicle-image";
import type { SpecItem, Vehicle } from "@/db/schema";
import { BRAND } from "@/lib/brand";
import { getFormOptions, getLocations, getVehicle, getVehicles, getVehicleSummaries } from "@/lib/data/public";
import { CATEGORY_LABELS, formatDate, formatLakh } from "@/lib/format";
import { rupees } from "@/lib/maps";
import { breadcrumbJsonLd, buildMetadata, faqJsonLd, vehicleJsonLd } from "@/lib/seo";
import { cn } from "@/lib/utils";

/** Blocking render: unknown slugs return a real 404, known ones are prerendered. */
export const instant = false;

export async function generateStaticParams() {
  const vehicles = await getVehicles();
  return vehicles.map((v) => ({ slug: v.slug }));
}

export async function generateMetadata({ params }: PageProps<"/cars/[slug]">) {
  const { slug } = await params;
  const v = await getVehicle(slug);
  if (!v) return { title: "Vehicle not found", robots: { index: false } };
  // Defaults stay within what Google shows (about 60 / 155 characters) and follow the current verified price.
  return buildMetadata({
    path: `/cars/${v.slug}`,
    title: v.seoTitle || `${v.name} Price in Bhubaneswar & Test Drive`,
    description:
      v.seoDescription ||
      (v.startingPrice
        ? `${v.name} in Bhubaneswar from ${formatLakh(v.startingPrice)}* ex-showroom. See variants and specifications, then get the on-road price or book a test drive.`
        : `${v.name} in Bhubaneswar: variants, features and safety. Request the current price or book a test drive at ${BRAND.name}.`),
    image: v.heroImage ?? v.cardImage ?? undefined,
  });
}

function groupSpecs(specs: SpecItem[]) {
  const map = new Map<string, SpecItem[]>();
  for (const s of specs) map.set(s.group, [...(map.get(s.group) ?? []), s]);
  return [...map.entries()];
}

/** The overview is stored as plain text with blank lines between paragraphs. */
const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/** Answer-first opening line: what the car is, what it costs and what to do next. */
function answer(v: Vehicle) {
  const price = v.startingPrice ? ` from ${rupees(v.startingPrice)} ex-showroom` : "";
  const origin = v.isCbu ? " It is imported as a completely built unit (CBU), so allocation is limited." : "";
  return `The ${v.name} is a ${v.bodyType.replace(/\b([A-Z][a-z]+)\b/g, (w) => w.toLowerCase())} available at ${BRAND.name}${price}.${origin} Book a test drive at our Pahal showroom or ask us for the on-road price in Odisha.`;
}

export default async function VehiclePage({ params }: PageProps<"/cars/[slug]">) {
  const { slug } = await params;
  const [v, options, all, locations] = await Promise.all([getVehicle(slug), getFormOptions(), getVehicleSummaries(), getLocations()]);
  if (!v) notFound();

  const showroom = locations.find((l) => l.type !== "workshop");
  const hasGallery = v.exteriorGallery.length + v.interiorGallery.length > 0;
  const related = [...all.filter((r) => r.slug !== v.slug && r.category === v.category), ...all.filter((r) => r.slug !== v.slug && r.category !== v.category)].slice(0, 3);
  const heroImage = v.heroImage ?? v.cardImage;

  const quickStats = [
    v.powertrains[0]?.power ? { icon: Gauge, label: "Power", value: v.powertrains.map((p) => p.power).filter(Boolean)[0] as string } : null,
    v.safety.rating ? { icon: ShieldCheck, label: "Safety", value: v.safety.rating } : v.safety.airbags ? { icon: ShieldCheck, label: "Airbags", value: v.safety.airbags } : null,
    v.fuelTypes.length ? { icon: Zap, label: "Fuel", value: v.fuelTypes.join(" / ") } : null,
    v.seatingOptions.length ? { icon: Users, label: "Seating", value: v.seatingOptions.join(" or ") } : v.seating ? { icon: Users, label: "Seating", value: v.seating } : null,
  ].filter(Boolean) as { icon: typeof Gauge; label: string; value: string }[];

  const nav = [
    { id: "overview", label: "Overview" },
    { id: "gallery", label: "Gallery" },
    v.keyFeatures.length ? { id: "features", label: "Features" } : null,
    v.powertrains.length ? { id: "performance", label: "Performance" } : null,
    { id: "safety", label: "Safety" },
    v.technology.length ? { id: "technology", label: "Technology" } : null,
    v.variants.length ? { id: "variants", label: "Variants" } : null,
    v.colours.length ? { id: "colours", label: "Colours" } : null,
    v.specs.length ? { id: "specifications", label: "Specifications" } : null,
    v.faqs.length ? { id: "faqs", label: "FAQs" } : null,
    { id: "enquire", label: "Test drive and price" },
  ].filter(Boolean) as { id: string; label: string }[];

  const glance = [
    { label: "Body type", value: v.bodyType },
    v.fuelTypes.length ? { label: "Fuel", value: v.fuelTypes.join(", ") } : null,
    v.transmissions.length ? { label: "Transmission", value: v.transmissions.join(", ") } : null,
    v.seatingOptions.length ? { label: "Seating", value: v.seatingOptions.join(" or ") } : v.seating ? { label: "Seating", value: v.seating } : null,
    v.designLines.length ? { label: "Design lines", value: v.designLines.join(", ") } : null,
    { label: "Build", value: v.isCbu ? "Imported (CBU)" : "Made in India" },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <>
      {/* 1 to 3: name, answer-first intro, price and the two enquiries. */}
      <section className="stage-dark relative overflow-hidden text-white">
        <div className="shell relative pt-6 md:pt-8">
          <Breadcrumbs
            items={[
              { name: "Home", href: "/" },
              { name: "Cars", href: "/cars" },
              { name: CATEGORY_LABELS[v.category] ?? v.category, href: `/cars/category/${v.category}` },
              { name: v.shortName },
            ]}
          />
          <div className="mt-4 grid items-center gap-6 pb-8 lg:grid-cols-12 lg:gap-12 lg:pb-10">
            <div className="lg:col-span-6">
              <p className="kicker-light">
                {v.isNewLaunch ? "New launch, " : ""}
                {v.bodyType}
                {v.isCbu ? ", imported" : ""}
              </p>
              <h1 className="h-display mt-3 text-[clamp(2.25rem,4.2vw,3.75rem)] leading-[1.04] text-white">{v.name}</h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed font-light text-white/75 md:text-[17px]">{answer(v)}</p>
              <div className="mt-5">
                <PriceTag v={v} tone="dark" size="lg" />
                <p className="mt-2 max-w-md text-xs leading-5 text-white/55">
                  {v.startingPrice
                    ? `Exact: ${rupees(v.startingPrice)} ex-showroom. ${v.priceNote ? `${v.priceNote} ` : ""}Checked ${formatDate(v.priceVerifiedAt)}. On-road price in Odisha varies by variant.`
                    : `${BRAND.oemCountryName} has not published a starting price we could verify. Ask us for the current ex-showroom and on-road price.`}
                </p>
                <Link href={`/finance?model=${v.slug}`} className="mt-2 inline-flex items-center gap-2 text-xs text-white/80 underline decoration-white/30 underline-offset-4 hover:text-white">
                  Estimate your EMI <Arrow />
                </Link>
              </div>
              <div id="model-actions" className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href="#price" variant="light" size="lg">
                  {v.startingPrice ? "Get on-road price" : "Request current price"}
                </ButtonLink>
                <ButtonLink href="#test-drive" variant="outline-light" size="lg">
                  Book a test drive
                </ButtonLink>
              </div>
            </div>
            <div className="order-first lg:order-none lg:col-span-6">
              <VehicleImage
                vehicle={v}
                src={heroImage}
                fit="contain"
                alt={`${v.name}, ${v.bodyType}`}
                priority
                tone="dark"
                sizes="(min-width: 1320px) 640px, (min-width: 1024px) 50vw, 100vw"
                className="aspect-[16/9] w-full lg:aspect-[16/10]"
              />
            </div>
          </div>
        </div>
        {quickStats.length > 0 && (
          <div className="relative border-t border-white/15">
            <dl className="shell grid grid-cols-2 md:grid-cols-4">
              {quickStats.map((s, i) => (
                <div key={s.label} className={cn("flex items-center gap-3 py-4 md:px-6 md:first:pl-0", i > 0 && "md:border-l md:border-white/15")}>
                  <s.icon className="size-5 shrink-0 text-vw-cyan" aria-hidden />
                  <div>
                    <dt className="text-[11px] tracking-[0.14em] text-white/55 uppercase">{s.label}</dt>
                    <dd className="text-[15px] font-light">{s.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        )}
      </section>

      <SectionNav items={nav} />

      {/* 4: Overview */}
      <section id="overview" className="shell band grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Kicker>Overview</Kicker>
          <h2 className="h-section mt-5 text-vw-blue">Meet the {v.shortName}</h2>
          <div className="mt-6 space-y-5 text-[17px] leading-8 font-light text-ink">
            {paragraphs(v.overview).map((p) => (
              <p key={p.slice(0, 40)}>{p}</p>
            ))}
          </div>
          {(v.designLines.length > 0 || v.seatingOptions.length > 0) && (
            <div className={cn("mt-8 grid gap-px border border-hairline bg-hairline", v.designLines.length > 0 && v.seatingOptions.length > 0 && "sm:grid-cols-2")}>
              {v.designLines.length > 0 && (
                <div className="bg-white p-6">
                  <p className="text-[11px] tracking-[0.14em] text-ink-faint uppercase">Design lines</p>
                  <p className="mt-2 text-lg font-light text-vw-blue">{v.designLines.join(" or ")}</p>
                  <p className="mt-1 text-sm text-ink-soft">Each line has its own styling. Ask us which variants come in each.</p>
                </div>
              )}
              {v.seatingOptions.length > 0 && (
                <div className="bg-white p-6">
                  <p className="text-[11px] tracking-[0.14em] text-ink-faint uppercase">Seating layouts</p>
                  <p className="mt-2 text-lg font-light text-vw-blue">{v.seatingOptions.join(" or ")}</p>
                  <p className="mt-1 text-sm text-ink-soft">Choose the layout when you book.</p>
                </div>
              )}
            </div>
          )}
        </div>
        <aside className="lg:col-span-5">
          <div className="border border-hairline bg-mist p-7">
            <p className="kicker">At a glance</p>
            <ul className="mt-5 space-y-3">
              {v.highlights.map((h) => (
                <li key={h} className="flex gap-3 text-[15px] text-ink">
                  <Check className="mt-1 size-4 shrink-0 text-vw-cyan-deep" aria-hidden />
                  {h}
                </li>
              ))}
            </ul>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-hairline pt-6 text-sm">
              {glance.map((g) => (
                <div key={g.label}>
                  <dt className="text-ink-faint">{g.label}</dt>
                  <dd className="mt-0.5 text-ink">{g.value}</dd>
                </div>
              ))}
            </dl>
            {v.isCbu && (
              <p className="mt-6 border-t border-hairline pt-5 text-sm leading-relaxed text-ink-soft">
                The {v.shortName} is imported as a completely built unit. India gets a limited allocation, so we confirm availability and the waiting period when you enquire.
              </p>
            )}
          </div>
        </aside>
      </section>

      {/* 5: Gallery */}
      <section id="gallery" className="band bg-mist">
        <div className="shell">
          <SectionHeader eyebrow="Gallery" title={`${v.shortName}, inside and out`} />
          {hasGallery ? (
            <Gallery exterior={v.exteriorGallery} interior={v.interiorGallery} name={v.name} />
          ) : (
            <div className="grid gap-px border border-hairline bg-hairline md:grid-cols-2">
              <VehicleImage vehicle={v} src={v.cardImage} fit="contain" alt={`${v.name} exterior`} sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[16/10] w-full md:aspect-auto md:min-h-80" />
              <div className="flex flex-col justify-center bg-white p-8 sm:p-10">
                <Camera className="size-7 text-vw-cyan-deep" aria-hidden />
                <h3 className="h-title mt-4 text-vw-blue">See the {v.shortName} in person</h3>
                <p className="mt-3 text-ink-soft">
                  The full photo gallery is on its way. Colours, cabin materials and space are best judged up close at our showroom{showroom ? ` in ${showroom.locality}` : ""}.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <ButtonLink href={`/test-drive?model=${v.slug}`}>Book a visit and test drive</ButtonLink>
                  {v.sourceUrl && (
                    <ButtonLink href={v.sourceUrl} variant="secondary" target="_blank" rel="noopener noreferrer">
                      Official {BRAND.oem} page
                    </ButtonLink>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 6: Key features */}
      {v.keyFeatures.length > 0 && (
        <section id="features" className="shell band">
          <SectionHeader eyebrow="Key features" title="What stands out" />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {v.keyFeatures.map((f, i) => (
              <li key={f} className="border border-hairline bg-white p-6 lg:p-7">
                <span className="font-display text-3xl font-extralight text-vw-cyan-deep">{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-4 text-[17px] leading-snug font-light text-vw-blue">{f}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 7: Engine and performance */}
      {v.powertrains.length > 0 && (
        <section id="performance" className="stage-dark band text-white">
          <div className="shell">
            <SectionHeader tone="dark" eyebrow="Engine and performance" title="Choose your powertrain" />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {v.powertrains.map((p) => (
                <div key={p.name} className="border border-white/15 p-6 lg:p-7">
                  <p className="kicker-light">{p.fuel}</p>
                  <p className="mt-3 text-xl font-light">{p.name}</p>
                  <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                    {p.power && <div><dt className="text-white/55">Power</dt><dd>{p.power}</dd></div>}
                    {p.torque && <div><dt className="text-white/55">Torque</dt><dd>{p.torque}</dd></div>}
                    {p.transmission && <div className="col-span-2"><dt className="text-white/55">Transmission</dt><dd>{p.transmission}</dd></div>}
                  </dl>
                </div>
              ))}
            </div>
            <p className="mt-8 text-xs text-white/55">Figures as published by {BRAND.oemCountryName}. Engine and gearbox combinations vary by variant.</p>
          </div>
        </section>
      )}

      {/* 8 and 9: Safety and technology */}
      <section className="shell band grid gap-12 lg:grid-cols-2">
        <div id="safety" className="scroll-mt-36">
          <Kicker>Safety</Kicker>
          <h2 className="h-section mt-5 text-vw-blue">Built to protect</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            {v.safety.rating && <Badge icon={ShieldCheck} text={v.safety.rating} />}
            {v.safety.airbags && <Badge text={`${v.safety.airbags} airbags`} />}
            {v.safety.adas && <Badge text={v.safety.adas} />}
          </div>
          <ul className="mt-8 space-y-3">
            {(v.safety.features ?? []).map((f) => (
              <li key={f} className="flex gap-3 border-b border-hairline pb-3 text-[15px] text-ink">
                <Check className="mt-1 size-4 shrink-0 text-vw-cyan-deep" aria-hidden /> {f}
              </li>
            ))}
          </ul>
        </div>
        {v.technology.length > 0 && (
          <div id="technology" className="scroll-mt-36">
            <Kicker>Technology and infotainment</Kicker>
            <h2 className="h-section mt-5 text-vw-blue">Connected and assisted</h2>
            <ul className="mt-8 grid gap-px border border-hairline bg-hairline">
              {v.technology.map((t) => (
                <li key={t} className="flex items-start gap-4 bg-white p-4 text-[15px] text-ink">
                  <Cpu className="mt-0.5 size-5 shrink-0 text-vw-cyan-deep" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 10: Variants */}
      {v.variants.length > 0 && (
        <section id="variants" className="band bg-mist">
          <div className="shell">
            <SectionHeader
              eyebrow="Variants"
              title={`${v.shortName} variants`}
              subtitle="Features vary by variant. Ask us for the variant-wise price list and a side by side comparison."
              action={<ButtonLink href="#price" variant="secondary">Get variant prices</ButtonLink>}
            />
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {v.variants.map((x, i) => (
                <li key={x.name} className="border border-hairline bg-white p-6">
                  <span className="text-xs text-ink-faint">Variant {i + 1}</span>
                  <p className="mt-1 text-xl font-light text-vw-blue">{x.name}</p>
                  {x.highlights && <p className="mt-2 text-sm leading-6 text-ink-soft">{x.highlights}</p>}
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* 11: Colours */}
      {v.colours.length > 0 && (
        <section id="colours" className="shell band">
          <SectionHeader eyebrow="Colours" title="Pick your shade" subtitle="Swatches are indicative and availability varies by variant, so see the actual paint at our showroom." />
          <ul className="flex flex-wrap gap-6">
            {v.colours.map((c) => (
              <li key={c.name} className="flex w-28 flex-col items-center text-center">
                <span className="size-16 rounded-full border border-hairline" style={{ background: c.hex ?? "#ccc" }} aria-hidden />
                <span className="mt-3 text-sm text-ink">{c.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 12: Technical specifications */}
      {v.specs.length > 0 && (
        <section id="specifications" className={cn("band", v.colours.length ? "bg-mist" : "border-t border-hairline")}>
          <div className="shell">
            <SectionHeader eyebrow="Technical specifications" title="The numbers" />
            <div className="grid gap-8 lg:grid-cols-2">
              {groupSpecs(v.specs).map(([group, items]) => (
                <div key={group} className="border border-hairline bg-white p-6">
                  <h3 className="kicker">{group}</h3>
                  <table className="mt-4 w-full text-[15px]">
                    <tbody>
                      {items.map((s) => (
                        <tr key={s.label} className="border-b border-hairline last:border-0">
                          <th scope="row" className="py-3 pr-4 text-left font-normal text-ink-soft">{s.label}</th>
                          <td className="py-3 text-right text-ink">{s.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
            {v.sourceUrl && (
              <p className="mt-8 text-xs text-ink-faint">
                Source:{" "}
                <a href={v.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                  official {v.name} page
                </a>
                . Specifications can change, so confirm the details of your chosen variant with our sales team.
              </p>
            )}
          </div>
        </section>
      )}

      {/* 13: FAQs */}
      {v.faqs.length > 0 && (
        <section id="faqs" className="shell band">
          <SectionHeader eyebrow="FAQs" title={`${v.shortName}: your questions answered`} />
          <FaqList faqs={v.faqs} />
        </section>
      )}

      {/* 14: Test drive and price */}
      <section id="enquire" className="stage-dark band text-white">
        <div className="shell grid gap-px border border-white/15 bg-white/15 lg:grid-cols-2">
          <div id="test-drive" className="scroll-mt-36 bg-vw-blue p-6 sm:p-10">
            <Kicker tone="dark">Book a test drive</Kicker>
            <h2 className="h-section mt-5 text-white">Drive the {v.shortName}</h2>
            <p className="mt-3 mb-8 text-sm text-white/70">Pick a day and time and we will call to confirm the slot.</p>
            <LeadForm
              enquiryType="test_drive"
              formId={`td-${v.slug}`}
              options={options}
              defaultVehicle={v.slug}
              fields={["vehicle", "location", "date", "time"]}
              locationFilter="showroom"
              submitLabel="Book test drive"
              tone="dark"
            />
          </div>
          <div id="price" className="scroll-mt-36 bg-vw-blue p-6 sm:p-10">
            <Kicker tone="dark">{v.startingPrice ? "On-road price" : "Current price"}</Kicker>
            <h2 className="h-section mt-5 text-white">Price, offers and finance</h2>
            <p className="mt-3 mb-8 text-sm text-white/70">Get the on-road price in Odisha, your exchange value and EMI options.</p>
            <LeadForm
              enquiryType="price_request"
              formId={`cb-${v.slug}`}
              options={options}
              defaultVehicle={v.slug}
              fields={["email", "vehicle", "message"]}
              submitLabel={v.startingPrice ? "Get on-road price" : "Request current price"}
              tone="dark"
              messagePlaceholder="For example: variant, colour, exchange car, finance"
            />
          </div>
        </div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="shell band">
          <SectionHeader
            eyebrow="Keep exploring"
            title="Other Volkswagen models"
            action={
              <Link href="/compare" className="arrow-link text-sm">
                Compare models <Arrow />
              </Link>
            }
          />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <VehicleCard key={r.slug} v={r} />
            ))}
          </div>
        </section>
      )}

      <VehicleActionBar name={v.name} price={v.startingPrice} priceLabel={v.priceLabel} />

      <JsonLd data={vehicleJsonLd(v)} />
      {v.faqs.length > 0 && <JsonLd data={faqJsonLd(v.faqs)} />}
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Cars", path: "/cars" },
          { name: v.name, path: `/cars/${v.slug}` },
        ])}
      />
    </>
  );
}

function Badge({ text, icon: Icon }: { text: string; icon?: typeof ShieldCheck }) {
  return (
    <span className="inline-flex items-center gap-2 border border-hairline bg-mist px-4 py-2 text-sm text-vw-blue">
      {Icon && <Icon className="size-4 text-vw-cyan-deep" aria-hidden />}
      {text}
    </span>
  );
}
