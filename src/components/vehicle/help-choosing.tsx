import { type FormOptions, LeadForm } from "@/components/forms/lead-form";
import { Arrow } from "@/components/ui/arrow";
import { Kicker } from "@/components/ui/section";
import { BRAND } from "@/lib/brand";
import Link from "next/link";

/**
 * Fallback for visitors who reach the end of a list without picking a car: a two-field callback form on the dark
 * Volkswagen blue stage. `ev` is accepted for older callers and no longer changes anything.
 */
export function HelpChoosing({ options, formId }: { options: FormOptions; formId: string; ev?: boolean }) {
  return (
    <section aria-labelledby={`${formId}-title`} className="stage-dark text-white">
      <div className="shell grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-2 lg:gap-20">
        <div>
          <Kicker tone="dark">Need help choosing?</Kicker>
          <h2 id={`${formId}-title`} className="h-section mt-5 text-white">
            Not sure which {BRAND.oem} fits you?
          </h2>
          <p className="mt-5 max-w-lg text-lead font-light text-white/75">
            Tell us your budget and how you drive. Our team will call with the models that suit you, today&apos;s prices and a test drive slot.
          </p>
          <Link href="/compare" className="arrow-link mt-8 text-sm">
            Or compare models side by side <Arrow />
          </Link>
        </div>
        <LeadForm
          enquiryType="callback"
          formId={formId}
          options={options}
          fields={["vehicle", "message"]}
          submitLabel="Call me back"
          tone="dark"
          messagePlaceholder="e.g. budget, city or highway driving, family size"
        />
      </div>
    </section>
  );
}
