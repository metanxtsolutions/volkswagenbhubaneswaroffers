import type { Faq } from "@/db/schema";

/**
 * Questions and answers as native details/summary rows: keyboard and screen reader support for free, and every
 * answer is in the HTML for crawlers. Pair with faqJsonLd(faqs) so the same answers are in the structured data.
 */
export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="border-t border-hairline">
      {faqs.map((f) => (
        <details key={f.q} className="group border-b border-hairline [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 text-left">
            <span className="font-display text-lg leading-snug font-light text-vw-blue sm:text-xl">{f.q}</span>
            <span className="relative mt-1 block size-5 shrink-0 text-vw-cyan-deep" aria-hidden>
              <span className="absolute top-1/2 left-0 block h-px w-5 bg-current" />
              <span className="absolute top-0 left-1/2 block h-5 w-px bg-current transition-transform duration-300 group-open:scale-y-0" />
            </span>
          </summary>
          <p className="max-w-3xl pb-7 text-[15px] leading-7 text-ink-soft">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
