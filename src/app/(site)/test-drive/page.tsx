import { Suspense } from "react";
import { CalendarCheck, Car, PhoneCall } from "lucide-react";
import { LeadForm } from "@/components/forms/lead-form";
import { PageHero } from "@/components/ui/section";
import { getFormOptions, getSiteSettings } from "@/lib/data/public";
import { telHref, whatsappHref } from "@/lib/format";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    path: "/test-drive",
    title: "Book a TATA Car Test Drive in Kolkata | OSL Future",
    description: "Book a test drive of any TATA car or Tata.ev at OSL Future, Kolkata. Choose your model, showroom, date and time, and we'll confirm your slot.",
  });
}

export default async function TestDrivePage({ searchParams }: PageProps<"/test-drive">) {
  const [options, site] = await Promise.all([getFormOptions(), getSiteSettings()]);
  return (
    <>
      <PageHero eyebrow="Test drive" title="Book a test drive" subtitle="Choose a model, a showroom and a time that suits you. Our team will call to confirm." />
      <section className="container-x grid gap-12 py-14 sm:py-20 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="rounded-[var(--radius-card)] border border-line p-6 shadow-[var(--shadow-card)] sm:p-10">
            <h2 className="text-2xl font-extrabold">Your details</h2>
            <p className="mt-1 mb-8 text-sm text-muted">Fields marked * are required.</p>
            <Suspense fallback={<TestDriveForm options={options} />}>
              <PreselectedForm searchParams={searchParams} options={options} />
            </Suspense>
          </div>
        </div>
        <aside className="space-y-6 lg:col-span-5">
          {[
            { icon: Car, title: "Any TATA, any fuel", text: "Petrol, diesel, CNG and Tata.ev. We'll confirm demo vehicle availability when we call." },
            { icon: CalendarCheck, title: "Your schedule", text: "Choose a preferred date and time of day. We'll fit around you." },
            { icon: PhoneCall, title: "Quick confirmation", text: "A member of our sales team calls to confirm the slot and answer any questions." },
          ].map((b) => (
            <div key={b.title} className="flex gap-4 rounded-[var(--radius-card)] bg-mist p-6">
              <b.icon className="size-6 shrink-0 text-tata" aria-hidden />
              <div>
                <h3 className="font-display font-bold">{b.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted">{b.text}</p>
              </div>
            </div>
          ))}
          {(site.salesPhone || site.whatsappNumber) && (
            <div className="rounded-[var(--radius-card)] studio-dark p-6 text-white">
              <p className="font-display text-lg font-bold">Prefer to talk?</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {site.salesPhone && <a href={telHref(site.salesPhone)} className="font-display rounded-full bg-white px-5 py-2.5 text-[13px] font-bold text-ink">Call {site.salesPhone}</a>}
                {site.whatsappNumber && (
                  <a href={whatsappHref(site.whatsappNumber, "Hello OSL Future, I would like to book a test drive.")} target="_blank" rel="noopener noreferrer" className="font-display rounded-full bg-whatsapp px-5 py-2.5 text-[13px] font-bold text-[#073b1d]">
                    WhatsApp
                  </a>
                )}
              </div>
            </div>
          )}
        </aside>
      </section>
    </>
  );
}

type Options = Awaited<ReturnType<typeof getFormOptions>>;

async function PreselectedForm({ searchParams, options }: { searchParams: PageProps<"/test-drive">["searchParams"]; options: Options }) {
  const sp = await searchParams;
  const model = typeof sp.model === "string" ? sp.model : undefined;
  const location = typeof sp.location === "string" ? sp.location : undefined;
  const ev = sp.type === "ev";
  return <TestDriveForm options={options} model={model} location={location} ev={ev} />;
}

function TestDriveForm({ options, model, location, ev }: { options: Options; model?: string; location?: string; ev?: boolean }) {
  return (
    <LeadForm
      key={`${model ?? (ev ? "ev" : "any")}:${location ?? ""}`}
      enquiryType="test_drive"
      formId="test-drive-page"
      options={options}
      defaultVehicle={options.vehicles.some((v) => v.slug === model) ? model : undefined}
      defaultLocation={options.locations.some((l) => l.slug === location && l.type !== "workshop") ? location : undefined}
      vehicleFilter={ev ? "electric" : undefined}
      fields={["email", "vehicle", "location", "date", "time", "message"]}
      locationFilter="showroom"
      submitLabel="Book Test Drive"
    />
  );
}
