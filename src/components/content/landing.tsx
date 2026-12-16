import { Check } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { FaqList } from "@/components/content/faq-list";
import { LeadForm } from "@/components/forms/lead-form";
import { Arrow } from "@/components/ui/arrow";
import { Kicker, SectionHeader } from "@/components/ui/section";
import type { Faq } from "@/db/schema";

/** Building blocks shared by the finance, exchange, insurance, accessories and service pages. */

export function Steps({ eyebrow, title, steps }: { eyebrow: string; title: string; steps: { title: string; text: string }[] }) {
  return (
    <section className="shell band">
      <SectionHeader eyebrow={eyebrow} title={title} />
      <ol className="grid gap-px border border-hairline bg-hairline md:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.title} className="bg-white p-7 lg:p-8">
            <span className="font-display text-4xl font-extralight text-vw-cyan-deep">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-5 text-xl font-light text-vw-blue">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Checklists({ eyebrow, title, subtitle, lists }: { eyebrow: string; title: string; subtitle?: string; lists: { title: string; items: string[] }[] }) {
  return (
    <section className="band bg-mist">
      <div className="shell">
        <SectionHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />
        <div className="grid gap-6 md:grid-cols-2">
          {lists.map((l) => (
            <div key={l.title} className="border border-hairline bg-white p-7 lg:p-9">
              <h3 className="text-xl font-light text-vw-blue">{l.title}</h3>
              <ul className="mt-5 space-y-3 text-[15px] leading-relaxed text-ink">
                {l.items.map((it) => (
                  <li key={it} className="flex gap-3">
                    <Check className="mt-1 size-4 shrink-0 text-vw-cyan-deep" aria-hidden /> {it}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function EnquiryBand({ id, eyebrow, title, text, form }: { id: string; eyebrow: string; title: string; text: ReactNode; form: ComponentProps<typeof LeadForm> }) {
  return (
    <section id={id} className="stage-dark band text-white">
      <div className="shell grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <Kicker tone="dark">{eyebrow}</Kicker>
          <h2 className="h-section mt-5 text-white">{title}</h2>
          <div className="mt-5 max-w-md text-lead font-light text-white/75">{text}</div>
        </div>
        <div className="border border-white/15 bg-white/[0.04] p-6 sm:p-8">
          <LeadForm tone="dark" {...form} />
        </div>
      </div>
    </section>
  );
}

export function FaqSection({ title, faqs, id = "faqs" }: { title: string; faqs: Faq[]; id?: string }) {
  return (
    <section id={id} className="shell band">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <SectionHeader eyebrow="FAQs" title={title} className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]" />
        </div>
        <div className="lg:col-span-8">
          <FaqList faqs={faqs} />
        </div>
      </div>
    </section>
  );
}

/** Links to the related buying and ownership pages, so each page passes visitors (and crawlers) to the next step. */
export function RelatedLinks({ links }: { links: { href: string; label: string; text: string }[] }) {
  return (
    <section className="shell pb-16 sm:pb-24">
      <div className="grid gap-px border border-hairline bg-hairline md:grid-cols-3">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="group bg-white p-7 transition-colors hover:bg-mist">
            <p className="arrow-link font-display text-xl font-light">
              {l.label} <Arrow />
            </p>
            <p className="mt-2 text-sm text-ink-soft">{l.text}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
