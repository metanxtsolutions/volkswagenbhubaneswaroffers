import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** TATA.CARS wordmark beside the dealer name. Replaced by the uploaded logo when Admin → Settings → Logo URL is set. */
export function Logo({ logoUrl, tone = "light", className }: { logoUrl?: string; tone?: "light" | "dark"; className?: string }) {
  return (
    <Link
      href="/"
      aria-label="TATA OSL Future, home"
      className={cn(logoUrl ? "inline-flex items-center" : "inline-flex flex-col items-start gap-1.5", className)}
    >
      {logoUrl ? (
        <Image src={logoUrl} alt="TATA OSL Future" width={180} height={40} className="h-9 w-auto" priority />
      ) : (
        <>
          {/* White artwork; inverted for light backgrounds. Served as-is so the lettering stays crisp. */}
          <Image
            src="/images/brand/tata-cars-logo.png"
            alt="TATA.CARS"
            width={165}
            height={18}
            unoptimized
            priority
            className={cn("h-[15px] w-auto sm:h-[18px]", tone === "dark" && "invert")}
          />
          {/* Dealer name on one line under the wordmark, which keeps the lockup narrow enough for the desktop nav. */}
          <span className="flex items-baseline gap-1.5 leading-none whitespace-nowrap">
            <span className={cn("font-display text-[12px] font-bold tracking-wide sm:text-[13px]", tone === "light" ? "text-white" : "text-ink")}>OSL Future</span>
            <span className={cn("text-[8px] font-semibold uppercase tracking-[0.18em] sm:text-[9px]", tone === "light" ? "text-white/55" : "text-muted")}>
              Authorised Dealer
            </span>
          </span>
        </>
      )}
    </Link>
  );
}
