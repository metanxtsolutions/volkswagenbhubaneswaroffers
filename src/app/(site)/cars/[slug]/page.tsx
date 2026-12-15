import { BatteryCharging, Camera, Check, Cpu, Gauge, ShieldCheck, Zap } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/content/faq-list";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { Breadcrumbs, SectionHeader } from "@/components/ui/section";
import { Gallery } from "@/components/vehicle/gallery";
import { VehicleActionBar } from "@/components/vehicle/action-bar";
import { SectionNav } from "@/components/vehicle/section-nav";
import { PriceTag, VehicleCard } from "@/components/vehicle/vehicle-card";
import { VehicleImage } from "@/components/vehicle/vehicle-image";
import type { SpecItem } from "@/db/schema";
import { getFormOptions, getLocations, getVehicle, getVehicles, getVehicleSummaries } from "@/lib/data/public";
import { CATEGORY_LABELS, formatDate, formatLakh } from "@/lib/format";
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
    title: v.seoTitle || `${v.name} Price in Kolkata & Test Drive | OSL Future`,
    description:
      v.seoDescription ||
      (v.startingPrice
        ? `${v.name} price in Kolkata from ${formatLakh(v.startingPrice)}* ex-showroom. Compare variants, then get the on-road price or book a test drive at OSL Future.`
        : `${v.name} at OSL Future, Kolkata: variants, features and safety. Request today's price or book a test drive at our showroom.`),
    image: v.heroImage,
  });
}

function groupSpecs(specs: SpecItem[]) {
  const map = new Map<string, SpecItem[]>();
  for (const s of specs) map.set(s.group, [...(map.get(s.group) ?? []), s]);
  return [...map.entries()];
}

export default async function VehiclePage({ params }: PageProps<"/cars/[slug]">) {
  const { slug } = await params;
  const [v, options, all, locations] = await Promise.all([getVehicle(slug), getFormOptions(), getVehicleSummaries(), getLocations()]);
  if (!v) notFound();

  const ev = v.isElectric;
  const tone = ev ? "ev" : "dark";
  const showroom = locations.find((l) => l.type !== "workshop");
  const hasGallery = v.exteriorGallery.length + v.interiorGallery.length > 0;
  const related = all
    .filter((r) => r.slug !== v.slug && (r.category === v.category || r.isElectric === v.isElectric))
    .slice(0, 3);

  const quickStats = [
    ev && v.ev?.range ? { icon: BatteryCharging, label: "Certified range", value: v.ev.range.replace(/ARAI.*$/, "").replace("Up to ", "").trim() } : null,
    v.powertrains[0]?.power ? { icon: Gauge, label: "Power", value: v.powertrains.map((p) => p.power).filter(Boolean)[0] as string } : null,
    v.safety.rating ? { icon: ShieldCheck, label: "Safety", value: v.safety.rating } : v.safety.airbags ? { icon: ShieldCheck, label: "Airbags", value: v.safety.airbags } : null,
    v.fuelTypes.length ? { icon: Zap, label: ev ? "Powertrain" : "Fuel", value: v.fuelTypes.join(" · ") } : null,
  ].filter(Boolean) as { icon: typeof Gauge; label: string; value: string }[];

  const nav = [
    { id: "overview", label: "Overview" },
    { id: "gallery", label: "Gallery" },
    { id: "features", label: "Features" },
    { id: "performance", label: ev ? "Battery & range" : "Performance" },
    { id: "safety", label: "Safety" },
    { id: "technology", label: "Technology" },
    v.variants.length ? { id: "variants", label: "Variants" } : null,
    v.colours.length ? { id: "colours", label: "Colours" } : null,
    { id: "specifications", label: "Specifications" },
    v.faqs.length ? { id: "faqs", label: "FAQs" } : null,
    { id: "enquire", label: "Test drive & enquiry" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <>
      {/* 1–3: Name, tagline, price and the two enquiries open the page; TATA's campaign banners stay on the homepage. */}
      <section className={cn("relative overflow-hidden pt-28 text-white", ev ? "studio-ev" : "studio-dark")}>
        <div className="container-x relative z-[1]">
          <Breadcrumbs
            items={[
              { name: "Home", href: "/" },
              { name: "Cars", href: "/cars" },
              { name: CATEGORY_LABELS[v.category], href: `/cars/category/${v.category}` },
              { name: v.shortName },
            ]}
          />
          <div className="grid items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 lg:pb-16">
              <p className={cn("eyebrow", ev ? "text-ev-bright" : "text-tata-bright")}>
                {v.isNewLaunch ? "New launch · " : ""}
                {v.bodyType}
              </p>
              <h1 className="h-display mt-4">{v.name}</h1>
              {v.tagline && <p className="mt-4 text-lg text-white/70 italic">&ldquo;{v.tagline}&rdquo;</p>}
              <div className="mt-8">
                <PriceTag v={v} tone="dark" size="lg" />
                <p className="mt-2 max-w-md text-xs leading-5 text-white/45">
                  {v.startingPrice
                    ? `${v.priceNote} Verified ${formatDate(v.priceVerifiedAt)}. On-road price in Kolkata varies by variant.`
                    : "TATA Motors has not published a starting price for this model. Request today's ex-showroom and on-road price."}
                </p>
                <Link href={`/finance?model=${v.slug}`} className="mt-2 inline-block text-xs font-semibold text-white/80 underline decoration-white/30 underline-offset-4 hover:text-white">
                  Estimate your EMI →
                </Link>
              </div>
              <div id="model-actions" className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="#price" variant={ev ? "ev" : "primary"} size="lg">
                  {v.startingPrice ? "Get On-road Price" : "Request Price"}
                </ButtonLink>
                <ButtonLink href="#test-drive" variant="outline-light" size="lg">
                  Book a Test Drive
                </ButtonLink>
              </div>
            </div>
            <div className="lg:col-span-7">
              <VehicleImage
                vehicle={v}
                src={v.cardImage}
                fit="contain"
                alt={`${v.name}, ${v.bodyType}, at TATA OSL Future Kolkata`}
                priority
                tone="none"
                sizes="(min-width: 1320px) 770px, (min-width: 1024px) 58vw, 100vw"
                className="aspect-[16/10] w-full"
              />
            </div>
          </div>
        </div>
        {quickStats.length > 0 && (
          <div className="relative z-[1] border-t border-white/10 bg-black/20 backdrop-blur">
            <dl className="container-x grid grid-cols-2 divide-white/10 md:grid-cols-4 md:divide-x">
              {quickStats.map((s) => (
                <div key={s.label} className="flex items-center gap-3 py-5 md:px-6 md:first:pl-0">
                  <s.icon className={cn("size-5 shrink-0", ev ? "text-ev-bright" : "text-tata-bright")} aria-hidden />
                  <div>
                    <dt className="text-[11px] tracking-[0.14em] text-white/50 uppercase">{s.label}</dt>
                    <dd className="font-display text-[15px] font-bold">{s.value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        )}
      </section>

      <SectionNav items={nav} accent={ev ? "ev" : "tata"} />

      {/* 6: Overview */}
      <section id="overview" className="container-x grid gap-12 py-16 sm:py-20 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className={cn("eyebrow", ev ? "text-ev" : "text-tata")}>Overview</p>
          <h2 className="h-section mt-3">Meet the {v.shortName}</h2>
          <p className="mt-6 text-[17px] leading-8 text-ink/80">{v.overview}</p>
        </div>
        <aside className="lg:col-span-5">
          <div className="rounded-[var(--radius-card)] bg-mist p-7">
            <p className="eyebrow text-ink">At a glance</p>
            <ul className="mt-5 space-y-3">
              {v.highlights.map((h) => (
                <li key={h} className="flex gap-3 text-[15px]">
                  <Check className={cn("mt-0.5 size-5 shrink-0", ev ? "text-ev" : "text-tata")} aria-hidden />
                  {h}
                </li>
              ))}
            </ul>
            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-6 text-sm">
              <div><dt className="text-muted">Body type</dt><dd className="font-semibold">{v.bodyType}</dd></div>
              <div><dt className="text-muted">Fuel</dt><dd className="font-semibold">{v.fuelTypes.join(", ")}</dd></div>
              {v.transmissions.length > 0 && <div><dt className="text-muted">Transmission</dt><dd className="font-semibold">{v.transmissions.join(", ")}</dd></div>}
              {v.seating && <div><dt className="text-muted">Seating</dt><dd className="font-semibold">{v.seating}</dd></div>}
            </dl>
          </div>
        </aside>
      </section>

      {/* 4–5: Gallery */}
      <section id="gallery" className="bg-mist py-16 sm:py-20">
        <div className="container-x">
          <SectionHeader eyebrow="Gallery" title={`${v.shortName}, inside and out`} />
          {hasGallery ? (
            <Gallery exterior={v.exteriorGallery} interior={v.interiorGallery} name={v.name} />
          ) : (
            <div className="grid gap-6 overflow-hidden rounded-[var(--radius-card)] bg-white md:grid-cols-2">
              <VehicleImage vehicle={v} tone={tone} className="aspect-[16/10] md:aspect-auto md:min-h-80" />
              <div className="flex flex-col justify-center p-8 sm:p-10">
                <Camera className="size-8 text-muted" aria-hidden />
                <h3 className="mt-4 text-2xl font-extrabold">See the {v.shortName} in person</h3>
                <p className="mt-3 text-muted">
                  Our exterior and interior photo gallery is being updated. The best way to judge colours, cabin materials and space is up close, at our showroom{showroom ? ` in ${showroom.locality}` : ""}.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <ButtonLink href={`/test-drive?model=${v.slug}`} variant={ev ? "ev" : "primary"}>Book a visit & test drive</ButtonLink>
                  {v.sourceUrl && (
                    <ButtonLink href={v.sourceUrl} variant="secondary">View on tata.cars</ButtonLink>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 7: Key features */}
      <section id="features" className="container-x py-16 sm:py-20">
        <SectionHeader eyebrow="Key features" title="Designed around you" />
        <ul className="grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {v.keyFeatures.map((f, i) => (
            <li key={f} className="bg-white p-6">
              <span className={cn("font-display text-sm font-bold", ev ? "text-ev" : "text-tata")}>{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-3 font-display text-[17px] leading-snug font-bold">{f}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 8: Engine & performance / EV */}
      <section id="performance" className={cn("py-16 text-white sm:py-20", ev ? "studio-ev" : "studio-dark")}>
        <div className="container-x">
          <SectionHeader tone="dark" eyebrow={ev ? "Battery, range & charging" : "Engine & performance"} title={ev ? "Electric performance" : "Choose your powertrain"} />
          {ev && v.ev && (
            <div className="mb-10 grid gap-4 md:grid-cols-3">
              {v.ev.battery && <Stat label="Battery" value={v.ev.battery} />}
              {v.ev.range && <Stat label="Certified range" value={v.ev.range} />}
              {v.ev.realWorldRange && <Stat label="Real-world range" value={v.ev.realWorldRange} />}
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {v.powertrains.map((p) => (
              <div key={p.name} className="rounded-[var(--radius-card)] border border-white/10 bg-white/[0.04] p-6">
                <p className={cn("eyebrow", ev ? "text-ev-bright" : "text-tata-bright")}>{p.fuel}</p>
                <p className="font-display mt-2 text-xl font-extrabold">{p.name}</p>
                <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  {p.power && <div><dt className="text-white/50">Power</dt><dd className="font-semibold">{p.power}</dd></div>}
                  {p.torque && <div><dt className="text-white/50">Torque</dt><dd className="font-semibold">{p.torque}</dd></div>}
                  {p.transmission && <div className="col-span-2"><dt className="text-white/50">Transmission</dt><dd className="font-semibold">{p.transmission}</dd></div>}
                </dl>
              </div>
            ))}
          </div>
          {ev && v.ev && (v.ev.charging?.length || v.ev.warranty || v.ev.v2l || v.ev.v2v) && (
            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              {v.ev.charging && v.ev.charging.length > 0 && (
                <div className="rounded-[var(--radius-card)] border border-white/10 bg-white/[0.04] p-6">
                  <p className="font-display text-lg font-bold">Charging</p>
                  <ul className="mt-4 divide-y divide-white/10 text-sm">
                    {v.ev.charging.map((c) => (
                      <li key={c.method} className="flex justify-between gap-4 py-3">
                        <span className="text-white/70">{c.method}</span>
                        <span className="text-right font-semibold">{c.time}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="rounded-[var(--radius-card)] border border-white/10 bg-white/[0.04] p-6 text-sm leading-6">
                <p className="font-display text-lg font-bold">Ownership</p>
                {v.ev.warranty && <p className="mt-3 text-white/75">{v.ev.warranty}</p>}
                {(v.ev.v2l || v.ev.v2v) && (
                  <p className="mt-3 text-white/75">
                    {v.ev.v2l && <>Vehicle-to-load: <strong className="text-white">{v.ev.v2l}</strong>. </>}
                    {v.ev.v2v && <>Vehicle-to-vehicle: <strong className="text-white">{v.ev.v2v}</strong>.</>}
                  </p>
                )}
              </div>
            </div>
          )}
          <p className="mt-8 text-xs text-white/45">
            {ev ? "Range is ARAI-certified under MIDC (Part 1 + Part 2) unless stated. Acceleration and charging times are as published by Tata.ev under test conditions. Real-world results vary." : "Figures as published by TATA Motors. Availability of engine and gearbox combinations varies by variant."}
          </p>
        </div>
      </section>

      {/* 9–10: Safety & technology */}
      <section className="container-x grid gap-12 py-16 sm:py-20 lg:grid-cols-2">
        <div id="safety">
          <p className={cn("eyebrow", ev ? "text-ev" : "text-tata")}>Safety</p>
          <h2 className="h-section mt-3">Built to protect</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            {v.safety.rating && <Badge icon={ShieldCheck} text={v.safety.rating} ev={ev} />}
            {v.safety.airbags && <Badge text={`${v.safety.airbags} airbags`} ev={ev} />}
            {v.safety.adas && <Badge text={v.safety.adas} ev={ev} />}
          </div>
          <ul className="mt-8 space-y-3">
            {(v.safety.features ?? []).map((f) => (
              <li key={f} className="flex gap-3 border-b border-line pb-3 text-[15px]">
                <Check className={cn("mt-0.5 size-5 shrink-0", ev ? "text-ev" : "text-tata")} aria-hidden /> {f}
              </li>
            ))}
          </ul>
        </div>
        <div id="technology">
          <p className={cn("eyebrow", ev ? "text-ev" : "text-tata")}>Technology & infotainment</p>
          <h2 className="h-section mt-3">Connected, always</h2>
          <ul className="mt-8 grid gap-3">
            {v.technology.map((t) => (
              <li key={t} className="flex items-start gap-4 rounded-2xl bg-mist p-4 text-[15px]">
                <Cpu className={cn("mt-0.5 size-5 shrink-0", ev ? "text-ev" : "text-tata")} aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 11: Variants */}
      {v.variants.length > 0 && (
        <section id="variants" className="bg-mist py-16 sm:py-20">
          <div className="container-x">
            <SectionHeader
              eyebrow="Variants"
              title={`${v.shortName} variants`}
              subtitle="Feature availability varies by variant. Ask us for the variant-wise price list and a comparison."
              action={<ButtonLink href="#price" variant="secondary">Get variant prices</ButtonLink>}
            />
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {v.variants.map((x, i) => (
                <li key={x.name} className="rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card)]">
                  <span className="text-xs font-semibold text-muted">Variant {i + 1}</span>
                  <p className="font-display mt-1 text-xl font-extrabold">{x.name}</p>
                  {x.highlights && <p className="mt-2 text-sm leading-6 text-muted">{x.highlights}</p>}
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* 12: Colours */}
      {v.colours.length > 0 && (
        <section id="colours" className="container-x py-16 sm:py-20">
          <SectionHeader eyebrow="Colours" title="Pick your shade" subtitle="Swatches are indicative. Colour availability varies by variant and edition, so see the actual paint at our showroom." />
          <ul className="flex flex-wrap gap-6">
            {v.colours.map((c) => (
              <li key={c.name} className="flex w-28 flex-col items-center text-center">
                <span className="size-16 rounded-full border border-line shadow-inner" style={{ background: c.hex ?? "#ccc" }} aria-hidden />
                <span className="mt-3 text-sm font-semibold">{c.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 13: Technical specifications */}
      <section id="specifications" className={cn("py-16 sm:py-20", v.colours.length ? "bg-mist" : "")}>
        <div className="container-x">
          <SectionHeader eyebrow="Technical specifications" title="The numbers" />
          <div className="grid gap-8 lg:grid-cols-2">
            {groupSpecs(v.specs).map(([group, items]) => (
              <div key={group} className="rounded-[var(--radius-card)] border border-line bg-white p-6">
                <h3 className="eyebrow text-ink">{group}</h3>
                <table className="mt-4 w-full text-[15px]">
                  <tbody>
                    {items.map((s) => (
                      <tr key={s.label} className="border-b border-line last:border-0">
                        <th scope="row" className="py-3 pr-4 text-left font-normal text-muted">{s.label}</th>
                        <td className="py-3 text-right font-semibold">{s.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
          {v.sourceUrl && (
            <p className="mt-8 text-xs text-muted">
              Source:{" "}
              <a href={v.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
                official {v.name} page
              </a>
              . Specifications can change, so confirm details for your chosen variant with our sales team.
            </p>
          )}
        </div>
      </section>

      {/* 14: FAQs */}
      {v.faqs.length > 0 && (
        <section id="faqs" className="container-x py-16 sm:py-20">
          <SectionHeader eyebrow="FAQs" title={`${v.shortName}: your questions answered`} />
          <FaqList faqs={v.faqs} />
        </section>
      )}

      {/* 15–16: Test drive + callback */}
      <section id="enquire" className={cn("py-16 text-white sm:py-24", ev ? "studio-ev" : "studio-dark")}>
        <div className="container-x grid gap-10 lg:grid-cols-2">
          <div id="test-drive" className="scroll-mt-36 rounded-[var(--radius-card)] border border-white/10 bg-white/[0.04] p-6 sm:p-8">
            <p className={cn("eyebrow", ev ? "text-ev-bright" : "text-tata-bright")}>Book a test drive</p>
            <h2 className="mt-3 text-3xl font-extrabold">Drive the {v.shortName}</h2>
            <p className="mt-2 mb-6 text-sm text-white/60">Pick a showroom and we&apos;ll call to confirm a time.</p>
            <LeadForm
              enquiryType="test_drive"
              formId={`td-${v.slug}`}
              options={options}
              defaultVehicle={v.slug}
              fields={["vehicle", "location", "date", "time"]}
              locationFilter="showroom"
              submitLabel="Book Test Drive"
              tone="dark"
            />
          </div>
          <div id="price" className="scroll-mt-36 rounded-[var(--radius-card)] border border-white/10 bg-white/[0.04] p-6 sm:p-8">
            <p className={cn("eyebrow", ev ? "text-ev-bright" : "text-tata-bright")}>Get on-road price</p>
            <h2 className="mt-3 text-3xl font-extrabold">Price, offers & finance</h2>
            <p className="mt-2 mb-6 text-sm text-white/60">Get today&apos;s on-road price in Kolkata, exchange value and EMI options.</p>
            <LeadForm
              enquiryType="price_request"
              formId={`cb-${v.slug}`}
              options={options}
              defaultVehicle={v.slug}
              fields={["email", "vehicle", "message"]}
              submitLabel={v.startingPrice ? "Get On-road Price" : "Request Price"}
              tone="dark"
              messagePlaceholder="e.g. variant, colour, exchange car, finance needs"
            />
          </div>
        </div>
      </section>

      {/* 17: Related */}
      {related.length > 0 && (
        <section className="container-x py-16 sm:py-20">
          <SectionHeader eyebrow="You may also like" title="Related TATA vehicles" action={<Link href="/compare" className="font-display text-sm font-bold text-tata hover:underline">Compare models →</Link>} />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <VehicleCard key={r.slug} v={r} />
            ))}
          </div>
        </section>
      )}

      <VehicleActionBar name={v.name} price={v.startingPrice} priceLabel={v.priceLabel} ev={ev} />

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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-white/10 bg-white/[0.04] p-6">
      <p className="text-[11px] tracking-[0.14em] text-white/50 uppercase">{label}</p>
      <p className="font-display mt-2 text-2xl font-extrabold">{value}</p>
    </div>
  );
}

function Badge({ text, icon: Icon, ev }: { text: string; icon?: typeof ShieldCheck; ev: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold", ev ? "bg-ev-soft text-[#006b63]" : "bg-tata-soft text-tata")}>
      {Icon && <Icon className="size-4" aria-hidden />}
      {text}
    </span>
  );
}
