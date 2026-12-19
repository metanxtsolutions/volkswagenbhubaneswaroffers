"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { preload } from "react-dom";
import { Arrow } from "@/components/ui/arrow";
import { buttonClass } from "@/components/ui/button";
import { CarArtWithReflection } from "@/components/vehicle/car-art";
import type { Vehicle } from "@/db/schema";
import { BRAND } from "@/lib/brand";
import { formatLakh } from "@/lib/format";
import { cn } from "@/lib/utils";

export type HeroSlide = {
  id: number;
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string | null;
  mobileImage: string | null;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string | null;
  secondaryCtaHref: string | null;
  /**
   * "artwork": the image already carries its own lettering, so it is shown whole with the actions under it. Otherwise
   * ("dark", or "ev" on older banners) the image is a photo and the headline and actions are set over it.
   */
  theme: "dark" | "ev" | "artwork";
  vehicle: (Pick<Vehicle, "name" | "silhouette" | "accentColor" | "isElectric" | "startingPrice" | "priceLabel"> & { cardImage?: string | null }) | null;
};

const INTERVAL = 6500;
const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Banner artwork at its native proportions: portrait on phones, 1920 x 925 from tablet up. The stage has the same
 * aspect ratio and the image is contained, never cropped, so lettering in the artwork always stays whole.
 */
function BannerPicture({ slide, priority, fit = "contain" }: { slide: HeroSlide; priority: boolean; fit?: "contain" | "cover" }) {
  // The first banner is the page's largest paint. Next's `preload` prop can't choose between <picture> sources, so
  // the first banner gets fetchPriority/loading here plus one preload per source, each limited to its media query.
  const common = { alt: slide.title, sizes: "100vw", ...(priority && { loading: "eager" as const, fetchPriority: "high" as const }) };
  const desktop = getImageProps({ ...common, src: slide.image!, width: 1920, height: 925, quality: 85 });
  const mobile = slide.mobileImage ? getImageProps({ ...common, src: slide.mobileImage, width: 1080, height: 1300, quality: 85 }) : null;
  const { srcSet: desktopSet, ...rest } = desktop.props;
  if (priority) {
    const image = { as: "image", imageSizes: "100vw", fetchPriority: "high" } as const;
    if (mobile) preload(mobile.props.src, { ...image, imageSrcSet: mobile.props.srcSet, media: "(max-width: 639px)" });
    preload(desktop.props.src, { ...image, imageSrcSet: desktopSet, media: mobile ? "(min-width: 640px)" : undefined });
  }
  return (
    <picture>
      {mobile && <source media="(max-width: 639px)" srcSet={mobile.props.srcSet} />}
      <source media="(min-width: 640px)" srcSet={desktopSet} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt is supplied through getImageProps */}
      <img {...rest} srcSet={desktopSet} className={cn("absolute inset-0 h-full w-full", fit === "cover" ? "object-cover" : "object-contain")} />
    </picture>
  );
}

/** A photo banner: the photo fills the stage and the headline, subtitle and actions sit over a shaded edge. */
function PhotoSlide({ slide, priority }: { slide: HeroSlide; priority: boolean }) {
  return (
    <div className="absolute inset-0 text-white">
      <BannerPicture slide={slide} priority={priority} fit="cover" />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-vw-blue-deep from-15% via-vw-blue-deep/75 via-45% to-transparent to-80% sm:bg-gradient-to-r sm:from-vw-blue-deep/85 sm:via-vw-blue-deep/40 sm:to-transparent"
      />
      <div className="shell relative flex h-full items-end pb-8 sm:items-center sm:pb-0">
        <div className="max-w-xl">
          {slide.eyebrow && <p className="kicker-light">{slide.eyebrow}</p>}
          <p className="font-display mt-3 text-[clamp(2rem,1.1rem+3.2vw,4rem)] leading-[1.04] font-extralight tracking-[-0.025em] text-white">
            {slide.title}
          </p>
          {slide.subtitle && <p className="mt-3 max-w-md text-[15px] leading-relaxed font-light text-white/85 sm:text-lead">{slide.subtitle}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={slide.ctaHref} className={buttonClass("primary", "md")}>
              {slide.ctaLabel}
            </Link>
            {slide.secondaryCtaLabel && slide.secondaryCtaHref && (
              <Link href={slide.secondaryCtaHref} className={buttonClass("outline-light", "md", "hidden min-[400px]:inline-flex")}>
                {slide.secondaryCtaLabel}
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** A banner without artwork: the studio stage with the model's illustration, its name, price and actions. */
function StudioSlide({ slide }: { slide: HeroSlide }) {
  const v = slide.vehicle;
  return (
    <div className="stage-dark absolute inset-0 text-white">
      <div className="shell grid h-full grid-rows-[auto_1fr] items-center gap-4 pt-8 pb-6 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:grid-rows-1 sm:gap-10 sm:py-10">
        <div className="relative z-[1] max-w-xl">
          {slide.eyebrow && <p className="kicker-light">{slide.eyebrow}</p>}
          <p className="font-display mt-4 text-[clamp(2rem,1.1rem+3.6vw,4.25rem)] leading-[1.04] font-extralight tracking-[-0.025em] text-white">
            {slide.title}
          </p>
          {slide.subtitle && <p className="mt-4 max-w-md text-[15px] leading-relaxed font-light text-white/75 sm:text-lead">{slide.subtitle}</p>}
          {v?.startingPrice ? (
            <p className="mt-4 text-sm text-white/65">
              {v.priceLabel || "Starting from"} <span className="font-display text-xl font-light text-white">{formatLakh(v.startingPrice)}*</span> ex-showroom
            </p>
          ) : v ? (
            <p className="mt-4 text-sm text-white/65">Request current price</p>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={slide.ctaHref} className={buttonClass("primary", "md")}>
              {slide.ctaLabel}
            </Link>
            {slide.secondaryCtaLabel && slide.secondaryCtaHref && (
              <Link href={slide.secondaryCtaHref} className={buttonClass("outline-light", "md", "hidden min-[400px]:inline-flex")}>
                {slide.secondaryCtaLabel}
              </Link>
            )}
          </div>
        </div>
        {v?.cardImage ? (
          <div className="relative mx-auto aspect-[16/10] w-full max-w-[720px] self-end overflow-hidden sm:self-center">
            <Image src={v.cardImage} alt={v.name} fill priority sizes="(min-width: 1024px) 720px, 100vw" className="object-cover" quality={85} />
          </div>
        ) : v && (
          <CarArtWithReflection
            silhouette={v.silhouette}
            accent={v.accentColor}
            title={`${v.name} illustration`}
            className="mx-auto aspect-[12/5] w-full max-w-[720px] self-end sm:self-center"
          />
        )}
      </div>
    </div>
  );
}

export function Hero({ headline, subline, slides }: { headline: string; subline: string; slides: HeroSlide[] }) {
  const [i, setI] = useState(0);
  // Rotation stops while the pointer or keyboard focus is on the carousel, and whenever the visitor presses pause.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // Starts stopped for visitors who ask for reduced motion; the button overrides either way.
  const reduceMotion = useReducedMotion();
  const [stopChoice, setStopChoice] = useState<boolean | null>(null);
  const stopped = stopChoice ?? Boolean(reduceMotion);
  const paused = hovered || focused || stopped;
  const slide = slides[i];

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setTimeout(() => setI((n) => (n + 1) % slides.length), INTERVAL);
    return () => clearTimeout(t);
  }, [i, paused, slides.length]);

  const step = (d: number) => setI((n) => (n + d + slides.length) % slides.length);
  const control = "grid size-10 shrink-0 place-items-center rounded-full border border-white/25 text-white transition-colors hover:border-white hover:bg-white hover:text-vw-blue";

  return (
    <section aria-labelledby="home-title">
      {slides.length > 0 && (
        <div
          className="surface-dark bg-vw-blue-deep text-white"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
          aria-roledescription="carousel"
          aria-label={`Featured ${BRAND.oem} models`}
        >
          {/* Stage: the banner's own proportions, never taller than the screen below the header and controls. */}
          <div className="relative aspect-[1080/1300] min-h-[540px] w-full overflow-hidden sm:aspect-[1920/925] sm:max-h-[calc(100svh-var(--header-h)-4rem)] sm:min-h-[440px] lg:min-h-[520px]">
            <AnimatePresence initial={false}>
              {slide && (
                <motion.div
                  key={slide.id}
                  className="absolute inset-0"
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${slides.length}: ${slide.title}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.8, ease: EASE }}
                >
                  {slide.image && slide.theme !== "artwork" ? (
                    <PhotoSlide slide={slide} priority={i === 0} />
                  ) : slide.image ? (
                    <Link href={slide.ctaHref} aria-label={`${slide.title}: ${slide.ctaLabel}`} className="absolute inset-0 block">
                      <BannerPicture slide={slide} priority={i === 0} />
                    </Link>
                  ) : (
                    <StudioSlide slide={slide} />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Controls sit under the stage, so nothing covers the artwork. */}
          <div className="border-t border-white/10">
            <div className="shell flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3">
              <div className="min-w-0">
                {slide?.image && slide.theme === "artwork" ? (
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                    <Link href={slide.ctaHref} className="arrow-link text-sm">
                      {slide.ctaLabel} <Arrow />
                    </Link>
                    {slide.secondaryCtaLabel && slide.secondaryCtaHref && (
                      <Link href={slide.secondaryCtaHref} className="arrow-link text-sm">
                        {slide.secondaryCtaLabel} <Arrow />
                      </Link>
                    )}
                  </div>
                ) : (
                  <p className="text-xs tracking-[0.16em] text-white/60 uppercase" aria-hidden>
                    {String(i + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
                  </p>
                )}
              </div>

              {slides.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStopChoice(!stopped)}
                    aria-label={stopped ? "Play banner rotation" : "Pause banner rotation"}
                    className={control}
                  >
                    {stopped ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
                  </button>
                  {/* Each bar sits in a 40px-tall button so it is easy to tap; the bar itself stays 2px. */}
                  <div className="flex items-center" role="tablist" aria-label="Choose banner">
                    {slides.map((s, n) => (
                      <button
                        key={s.id}
                        type="button"
                        role="tab"
                        aria-selected={n === i}
                        aria-label={s.title}
                        onClick={() => setI(n)}
                        className="grid h-10 place-items-center px-1.5"
                      >
                        <span className="relative block h-0.5 w-8 overflow-hidden bg-white/25 sm:w-12">
                          <span
                            className={cn("absolute inset-y-0 left-0 bg-vw-cyan", n === i ? "w-full" : "w-0")}
                            style={n === i && !paused ? { animation: `hero-progress ${INTERVAL}ms linear` } : undefined}
                          />
                        </span>
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => step(-1)} aria-label="Previous banner" className={cn(control, "hidden sm:grid")}>
                    <ChevronLeft className="size-4" aria-hidden />
                  </button>
                  <button type="button" onClick={() => step(1)} aria-label="Next banner" className={cn(control, "hidden sm:grid")}>
                    <ChevronRight className="size-4" aria-hidden />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Introduction: who we are, as the page's main heading, and the three ways in. */}
      <div className="border-b border-hairline bg-white">
        <div className="shell grid gap-10 py-14 sm:py-20 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <p className="kicker">
              <span className="inline-block h-px w-8 bg-current opacity-50" aria-hidden />
              Authorised {BRAND.oem} dealer, {BRAND.city}
            </p>
            <h1 id="home-title" className="h-section mt-5 max-w-2xl text-vw-blue">
              {headline}
            </h1>
            {subline && <p className="mt-5 max-w-xl text-lead font-light text-ink-soft">{subline}</p>}
          </div>
          <div className="lg:col-span-5">
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Link href="/test-drive" className={buttonClass("primary", "lg")}>
                Book a test drive
              </Link>
              <Link href="/cars" className={buttonClass("secondary", "lg")}>
                Explore the range
              </Link>
            </div>
            <p className="mt-5 text-xs text-ink-faint lg:text-right">*Ex-showroom prices as published by {BRAND.oemCountryName}.</p>
          </div>
        </div>
      </div>
      <style>{`@keyframes hero-progress{from{width:0}to{width:100%}}`}</style>
    </section>
  );
}
