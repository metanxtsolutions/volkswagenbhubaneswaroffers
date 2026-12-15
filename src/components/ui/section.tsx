import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
  tone = "light",
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  tone?: "light" | "dark";
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div className={cn("mb-10 flex flex-col gap-6 sm:mb-12", align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between", className)}>
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && <p className={cn("eyebrow mb-3", tone === "dark" ? "text-tata-bright" : "text-tata")}>{eyebrow}</p>}
        <h2 className={cn("h-section", tone === "dark" ? "text-white" : "text-ink")}>{title}</h2>
        {subtitle && <p className={cn("mt-4 text-base leading-7", tone === "dark" ? "text-white/65" : "text-muted")}>{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  subtitle,
  children,
  tone = "dark",
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  tone?: "dark" | "ev";
}) {
  return (
    <section className={cn("relative overflow-hidden pt-32 pb-16 text-white sm:pt-36 sm:pb-20", tone === "ev" ? "studio-ev" : "studio-dark")}>
      <div className="container-x relative z-[1]">
        {eyebrow && <p className={cn("eyebrow mb-4", tone === "ev" ? "text-ev-bright" : "text-tata-bright")}>{eyebrow}</p>}
        <h1 className="h-display max-w-4xl">{title}</h1>
        {subtitle && <p className="mt-5 max-w-2xl text-base leading-7 text-white/70 sm:text-lg">{subtitle}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}

export function Breadcrumbs({ items, tone = "dark" }: { items: { name: string; href?: string }[]; tone?: "dark" | "light" }) {
  return (
    <nav aria-label="Breadcrumb" className={cn("mb-6 text-xs", tone === "dark" ? "text-white/55" : "text-muted")}>
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {it.href ? (
              <a href={it.href} className={cn("hover:underline", tone === "dark" ? "hover:text-white" : "hover:text-ink")}>
                {it.name}
              </a>
            ) : (
              <span aria-current="page" className={tone === "dark" ? "text-white/85" : "text-ink"}>
                {it.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
