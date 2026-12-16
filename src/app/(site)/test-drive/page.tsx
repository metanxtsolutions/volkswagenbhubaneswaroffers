import { Suspense } from "react";
import { CalendarCheck, Car, PhoneCall } from "lucide-react";
import { LeadForm } from "@/components/forms/lead-form";
import { JsonLd } from "@/components/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { PageHero } from "@/components/ui/section";
import { BRAND } from "@/lib/brand";
import { getFormOptions, getLocations, getSiteSettings } from "@/lib/data/public";
import { telHref, whatsappHref } from "@/lib/format";
import { fullAddress } from "@/lib/maps";
import { breadcrumbJsonLd, buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/test-drive",
    title: "Book a Volkswagen Test Drive in Bhubaneswar",
    description: "Book a Volkswagen test drive in Bhubaneswar. Choose the Taigun, Virtus, Tayron R-Line, Tiguan R-Line or Golf GTI, pick a date and time, and we confirm the slot.",
  });
}

export default async function TestDrivePage({ searchParams }: PageProps<"/test-drive">) {
  const [options, site, locations] = await Promise.all([getFormOptions(), getSiteSettings(), getLocations()]);
  const showroom = locations.find((l) => l.type !== "workshop");
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Test drive" }]}
        eyebrow="Test drive"
        title="Book a Volkswagen test drive in Bhubaneswar"
        subtitle={`Choose a model, a day and a time below and our sales team calls to confirm the slot${showroom ? ` at ${showroom.name}, ${showroom.locality}` : ""}. It takes under a minute and there is no obligation to buy.`}
      />
      <section className="shell band grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="border border-hairline p-6 sm:p-10">
            <h2 className="h-title text-vw-blue">Your details</h2>
            <p className="mt-2 mb-8 text-sm text-ink-soft">Fields marked * are required.</p>
            <Suspense fallback={<TestDriveForm options={options} />}>
              <PreselectedForm searchParams={searchParams} options={options} />
            </Suspense>
          </div>
        </div>
        <aside className="lg:col-span-5">
          <ul className="grid gap-px border border-hairline bg-hairline">
            {[
              { icon: Car, title: "Every current Volkswagen", text: "Taigun, Virtus, Tayron R-Line, Tiguan R-Line and Golf GTI. We confirm which demo car is available when we call." },
              { icon: CalendarCheck, title: "Your schedule", text: "Choose a preferred date and time of day and we fit around you." },
              { icon: PhoneCall, title: "Quick confirmation", text: "A member of our sales team calls to confirm the slot and answer your questions." },
            ].map((b) => (
              <li key={b.title} className="flex gap-4 bg-white p-6">
                <b.icon className="size-5 shrink-0 text-vw-cyan-deep" aria-hidden />
                <div>
                  <h3 className="text-lg font-light text-vw-blue">{b.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">{b.text}</p>
                </div>
              </li>
            ))}
          </ul>
          {showroom && (
            <div className="mt-6 border border-hairline bg-mist p-6">
              <p className="kicker">Where you drive</p>
              <p className="mt-3 text-lg font-light text-vw-blue">{showroom.name}</p>
              <address className="mt-1 text-sm not-italic text-ink-soft">{showroom.addressLine ? fullAddress(showroom) : `${showroom.locality}, ${showroom.city}`}</address>
            </div>
          )}
          {(site.salesPhone || site.whatsappNumber) && (
            <div className="stage-dark mt-6 p-6 text-white">
              <p className="text-lg font-light">Prefer to talk?</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {site.salesPhone && <ButtonLink href={telHref(site.salesPhone)} variant="light" size="sm">Call {site.salesPhone}</ButtonLink>}
                {site.whatsappNumber && (
                  <ButtonLink href={whatsappHref(site.whatsappNumber, `Hello ${BRAND.name}, I would like to book a test drive.`)} variant="whatsapp" size="sm" target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </ButtonLink>
                )}
              </div>
            </div>
          )}
        </aside>
      </section>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Test drive", path: "/test-drive" }])} />
    </>
  );
}

type Options = Awaited<ReturnType<typeof getFormOptions>>;

async function PreselectedForm({ searchParams, options }: { searchParams: PageProps<"/test-drive">["searchParams"]; options: Options }) {
  const sp = await searchParams;
  const model = typeof sp.model === "string" ? sp.model : undefined;
  const location = typeof sp.location === "string" ? sp.location : undefined;
  return <TestDriveForm options={options} model={model} location={location} />;
}

function TestDriveForm({ options, model, location }: { options: Options; model?: string; location?: string }) {
  return (
    <LeadForm
      key={`${model ?? "any"}:${location ?? ""}`}
      enquiryType="test_drive"
      formId="test-drive-page"
      options={options}
      defaultVehicle={options.vehicles.some((v) => v.slug === model) ? model : undefined}
      defaultLocation={options.locations.some((l) => l.slug === location && l.type !== "workshop") ? location : undefined}
      fields={["email", "vehicle", "location", "date", "time", "message"]}
      locationFilter="showroom"
      submitLabel="Book test drive"
    />
  );
}
