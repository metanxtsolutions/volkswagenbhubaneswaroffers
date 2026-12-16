import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

/**
 * Dealership monogram and name. Deliberately not the Volkswagen roundel: that mark may only be used in the form and
 * placement the manufacturer's brand guidelines allow, so the site identifies the dealership by name instead.
 * Replaced by the uploaded lockup when Admin, Settings, Logo URL is set.
 *
 * `tone="light"` (the default) is white artwork for dark surfaces; `tone="dark"` is Volkswagen blue for white ones.
 */
export function Logo({ logoUrl, tone = "light", className }: { logoUrl?: string; tone?: "light" | "dark"; className?: string }) {
  const onDark = tone === "light";
  return (
    <Link href="/" aria-label={`${BRAND.name}, home`} className={cn("inline-flex shrink-0 items-center", className)}>
      {logoUrl ? (
        <Image src={logoUrl} alt={BRAND.name} width={180} height={40} className="h-9 w-auto" loading="eager" />
      ) : (
        <span className="flex items-center gap-3">
          <span
            className={cn(
              "font-display flex size-10 shrink-0 items-center justify-center rounded-full border text-[13px] font-medium tracking-tight sm:size-11",
              onDark ? "border-white text-white" : "border-vw-blue text-vw-blue",
            )}
            aria-hidden
          >
            VW
          </span>
          <span className="leading-tight">
            <span className={cn("font-display block text-[15px] font-medium tracking-tight whitespace-nowrap", onDark ? "text-white" : "text-vw-blue")}>
              {BRAND.name}
            </span>
            <span className={cn("block text-[10px] font-semibold tracking-[0.18em] whitespace-nowrap uppercase", onDark ? "text-white/65" : "text-ink-faint")}>
              Authorised dealer
            </span>
          </span>
        </span>
      )}
    </Link>
  );
}
