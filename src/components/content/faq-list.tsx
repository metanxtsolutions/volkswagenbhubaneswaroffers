import type { Faq } from "@/db/schema";

/** Expandable questions and answers. Pair with faqJsonLd(faqs) so the same answers are in the page's structured data. */
export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="divide-y divide-line rounded-[var(--radius-card)] border border-line">
      {faqs.map((f) => (
        <details key={f.q} className="group p-6 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[17px] font-bold">
            {f.q}
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mist text-lg transition-transform group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <p className="mt-4 max-w-3xl text-[15px] leading-7 text-muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
