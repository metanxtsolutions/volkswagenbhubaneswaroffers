import { Check } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { FaqList } from "@/components/content/faq-list";
import { LeadForm } from "@/components/forms/lead-form";
import { SectionHeader } from "@/components/ui/section";
import type { Faq } from "@/db/schema";

/** Building blocks shared by the finance, exchange, insurance and accessories pages. */

export function Steps({ eyebrow, title, steps }: { eyebrow: string; title: string; steps: { title: string; text: string }[] }) {
  return (
    <section className="container-x py-16 sm:py-24">
      <SectionHeader eyebrow={eyebrow} title={title} />
      <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.title} className="rounded-[var(--radius-card)] border border-line p-7">
            <span className="grid size-10 place-items-center rounded-full bg-tata-soft font-display font-extrabold text-tata">{i + 1}</span>
            <h3 className="mt-4 text-xl font-extrabold">{s.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Checklists({ eyebrow, title, subtitle, lists }: { eyebrow: string; title: string; subtitle?: string; lists: { title: string; items: string[] }[] }) {
  return (
    <section className="bg-mist py-16 sm:py-24">
      <div className="container-x">
        <SectionHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />
        <div className="grid gap-6 md:grid-cols-2">
          {lists.map((l) => (
            <div key={l.title} className="rounded-[var(--radius-card)] bg-white p-7">
              <h3 className="text-xl font-extrabold">{l.title}</h3>
              <ul className="mt-4 space-y-2.5 text-sm leading-6 text-ink/80">
                {l.items.map((it) => (
                  <li key={it} className="flex gap-3">
                    <Check className="mt-1 size-4 shrink-0 text-tata" aria-hidden /> {it}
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
    <section id={id} className="studio-dark scroll-mt-20 py-16 text-white sm:py-24">
      <div className="container-x grid gap-12 lg:grid-cols-2">
        <div>
          <p className="eyebrow text-tata-bright">{eyebrow}</p>
          <h2 className="h-section mt-3">{title}</h2>
          <div className="mt-4 max-w-md text-white/70">{text}</div>
        </div>
        <div className="rounded-[var(--radius-card)] border border-white/10 bg-white/[0.04] p-6 sm:p-8">
          <LeadForm tone="dark" {...form} />
        </div>
      </div>
    </section>
  );
}

export function FaqSection({ title, faqs, id = "faqs" }: { title: string; faqs: Faq[]; id?: string }) {
  return (
    <section id={id} className="container-x scroll-mt-20 py-16 sm:py-24">
      <SectionHeader eyebrow="FAQs" title={title} />
      <FaqList faqs={faqs} />
    </section>
  );
}

/** Links to the related buying and ownership pages, so each page passes visitors (and crawlers) to the next step. */
export function RelatedLinks({ links }: { links: { href: string; label: string; text: string }[] }) {
  return (
    <section className="container-x pb-16 sm:pb-24">
      <div className="grid gap-4 md:grid-cols-3">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="group rounded-[var(--radius-card)] border border-line p-6 transition-colors hover:border-tata">
            <p className="font-display text-lg font-extrabold group-hover:text-tata">{l.label} →</p>
            <p className="mt-1 text-sm text-muted">{l.text}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
