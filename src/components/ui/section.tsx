import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Kicker with the short leading rule used above headlines. */
export function Kicker({ children, tone = "light", className }: { children: ReactNode; tone?: "light" | "dark"; className?: string }) {
  return (
    <p className={cn(tone === "dark" ? "kicker-light" : "kicker", className)}>
      <span className="inline-block h-px w-8 bg-current opacity-50" aria-hidden />
      {children}
    </p>
  );
}

/**
 * Section opening: kicker, light headline, lead paragraph and an optional action on the right.
 * `tone="dark"` is for sections on Volkswagen blue.
 */
export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
  tone = "light",
  align = "left",
  as: Heading = "h2",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  tone?: "light" | "dark";
  align?: "left" | "center";
  as?: "h2" | "h3";
  className?: string;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "mb-10 flex flex-col gap-6 sm:mb-14",
        align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-3xl", align === "center" && "mx-auto")}>
        {eyebrow && <Kicker tone={tone}>{eyebrow}</Kicker>}
        <Heading className={cn("h-section", eyebrow && "mt-5", dark ? "text-white" : "text-vw-blue")}>{title}</Heading>
        {subtitle && <p className={cn("mt-5 text-lead font-light", dark ? "text-white/70" : "text-ink-soft")}>{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * Inner page opening: kicker, light display headline, lead and optional actions. Dark (the default) sits on the
 * Volkswagen blue studio; light is white with a hairline underneath. "ev" is an older name for dark.
 */
export function PageHero({
  eyebrow,
  title,
  subtitle,
  children,
  crumbs,
  tone = "dark",
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  /** Optional breadcrumb trail shown above the kicker. */
  crumbs?: { name: string; href?: string }[];
  tone?: "dark" | "light" | "ev";
}) {
  const dark = tone !== "light";
  return (
    <section className={cn("relative overflow-hidden", dark ? "stage-dark text-white" : "border-b border-hairline bg-white")}>
      <div className="shell relative pt-10 pb-14 md:pt-14 md:pb-20">
        {crumbs && <Breadcrumbs items={crumbs} tone={dark ? "dark" : "light"} />}
        <div className={cn("max-w-4xl", crumbs ? "mt-8" : "mt-2")}>
          {eyebrow && <p className={dark ? "kicker-light" : "kicker"}>{eyebrow}</p>}
          <h1 className={cn("h-display", eyebrow && "mt-5", dark ? "text-white" : "text-vw-blue")}>{title}</h1>
          {subtitle && <p className={cn("mt-6 max-w-2xl text-lead font-light", dark ? "text-white/75" : "text-ink-soft")}>{subtitle}</p>}
          {children && <div className="mt-9">{children}</div>}
        </div>
      </div>
    </section>
  );
}

export function Breadcrumbs({ items, tone = "dark" }: { items: { name: string; href?: string }[]; tone?: "dark" | "light" }) {
  const dark = tone === "dark";
  return (
    <nav aria-label="Breadcrumb" className={cn("mb-6 text-xs", dark ? "text-white/60" : "text-ink-faint")}>
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((it, i) => (
          <li key={`${it.name}-${i}`} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {it.href ? (
              <Link href={it.href} className={cn("transition-colors", dark ? "hover:text-vw-cyan" : "hover:text-vw-cyan-deep")}>
                {it.name}
              </Link>
            ) : (
              <span aria-current="page" className={dark ? "text-white/85" : "text-ink-soft"}>
                {it.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
