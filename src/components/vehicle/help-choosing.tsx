import Link from "next/link";
import { type FormOptions, LeadForm } from "@/components/forms/lead-form";

/** Fallback for visitors who reach the end of a list without picking a car: a two-field callback form. */
export function HelpChoosing({ options, formId, ev = false }: { options: FormOptions; formId: string; ev?: boolean }) {
  return (
    <section aria-label="Help choosing a car" className={ev ? "studio-ev text-white" : "studio-dark text-white"}>
      <div className="container-x grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className={ev ? "eyebrow text-ev-bright" : "eyebrow text-tata-bright"}>Need help choosing?</p>
          <h2 className="h-section mt-3">Not sure which TATA fits you?</h2>
          <p className="mt-4 max-w-lg text-[15px] leading-7 text-white/70">
            Tell us your budget and how you drive. Our team will call with the models that suit you, today&apos;s prices and a test drive slot.
          </p>
          <Link href="/compare" className="font-display mt-6 inline-block text-sm font-bold text-white hover:underline">
            Or compare models side by side →
          </Link>
        </div>
        <LeadForm
          enquiryType="callback"
          formId={formId}
          options={options}
          fields={["vehicle", "message"]}
          vehicleFilter={ev ? "electric" : undefined}
          submitLabel="Call Me Back"
          tone="dark"
          messagePlaceholder="e.g. budget, city or highway driving, family size"
        />
      </div>
    </section>
  );
}
