import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Thin arrow used by text links. It steps 4px right on hover inside an .arrow-link or .btn. */
export function Arrow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 12" width="18" height="11" fill="none" aria-hidden className={cn("shrink-0", className)}>
      <path d="M0 6h18M13 1l5 5-5 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Tertiary action: a text link with an arrow. Blue on light surfaces, white on dark ones. */
export function ArrowLink({
  href,
  children,
  className,
  ...rest
}: { href: string; children: ReactNode; className?: string } & Omit<ComponentProps<typeof Link>, "href" | "className">) {
  const classes = cn("arrow-link text-sm", className);
  if (/^(https?:|tel:|mailto:)/.test(href)) {
    return (
      <a href={href} className={classes} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
        <Arrow />
      </a>
    );
  }
  return (
    <Link href={href} className={classes} {...rest}>
      {children}
      <Arrow />
    </Link>
  );
}
