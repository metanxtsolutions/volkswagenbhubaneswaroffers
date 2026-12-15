"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, BadgeCheck, Pause, Play } from "lucide-react";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { preload } from "react-dom";
import { buttonClass } from "@/components/ui/button";
import { CarArt } from "@/components/vehicle/car-art";
import type { Vehicle } from "@/db/schema";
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
  theme: "dark" | "ev";
  vehicle: Pick<Vehicle, "name" | "silhouette" | "accentColor" | "isElectric" | "startingPrice" | "priceLabel"> | null;
};

const INTERVAL = 6500;
const EASE = [0.22, 1, 0.36, 1] as const;

/** Full-bleed banner: portrait artwork on phones, the 1920×925 banner from tablet up. */
function BannerPicture({ slide, priority }: { slide: HeroSlide; priority: boolean }) {
  // The first banner is the page's largest paint, so the browser fetches it first. Next's `preload` prop can't
  // choose between <picture> sources, so the first banner gets fetchPriority/loading here plus one preload per
  // source below, each limited to its source's media query so a device only downloads the one it shows.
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
      <img {...rest} srcSet={desktopSet} className="absolute inset-0 h-full w-full object-cover" />
    </picture>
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

  const ev = slide?.theme === "ev";
  const price = slide?.vehicle?.startingPrice;
  const step = (d: number) => setI((n) => (n + d + slides.length) % slides.length);
  const arrow = "absolute top-1/2 z-10 xl:top-[40%] grid size-11 -translate-y-1/2 place-items-center rounded-full bg-ink/35 text-white backdrop-blur-sm transition-colors hover:bg-ink/60";

  return (
    <section className="relative">
      {/* The banner starts below the fixed header so TATA's lettering at the top of the artwork stays visible. */}
      <div
        className="relative bg-ink pt-[72px] text-white"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
        aria-roledescription="carousel"
        aria-label="Featured TATA models"
      >
        <div className="relative">
          {/* Banner stage: edge to edge, never wider than the banner's own proportions, never taller than the screen. */}
          <div className="relative aspect-[1080/1300] w-full overflow-hidden sm:aspect-[1920/925] sm:max-h-[calc(100svh-72px)]">
            <AnimatePresence initial={false}>
              {slide && (
                <motion.div
                  key={slide.id}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.9, ease: EASE }}
                >
                  <Link href={slide.ctaHref} aria-label={`${slide.title}: ${slide.ctaLabel}`} className="absolute inset-0 block">
                    {slide.image ? (
                      <BannerPicture slide={slide} priority={i === 0} />
                    ) : (
                      <div className={cn("absolute inset-0 flex items-center justify-end", ev ? "studio-ev" : "studio-dark")}>
                        {slide.vehicle && (
                          <CarArt
                            silhouette={slide.vehicle.silhouette}
                            accent={slide.vehicle.accentColor}
                            electric={slide.vehicle.isElectric}
                            title={`${slide.vehicle.name} illustration`}
                            className="mr-[6%] w-[52%] drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]"
                          />
                        )}
                      </div>
                    )}
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>

            {slides.length > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label="Previous banner" className={cn(arrow, "left-3 sm:left-5")}>
                  <ArrowLeft className="size-5" aria-hidden />
                </button>
                <button type="button" onClick={() => step(1)} aria-label="Next banner" className={cn(arrow, "right-3 sm:right-5")}>
                  <ArrowRight className="size-5" aria-hidden />
                </button>
              </>
            )}
          </div>

          {/* Slide caption with the model's price and its two calls to action. From xl up it sits on the banner's
              lower-left corner, which TATA's artwork keeps free of lettering; below that the banner is too short to
              carry it beside the arrows (and the portrait artwork has lettering there), so it follows the banner. */}
          {slide && (
            <div className="pointer-events-none xl:absolute xl:inset-x-0 xl:bottom-[7%]">
              <div className="container-x">
                <div className="pointer-events-auto border-b border-white/10 py-6 xl:w-[380px] xl:rounded-2xl xl:border xl:border-white/15 xl:bg-ink/60 xl:p-6 xl:backdrop-blur-md">
                  {/* Who we are, on the first screen of every slide. */}
                  <p className="mb-3 flex items-center gap-1.5 text-[12px] font-semibold text-white/75">
                    <BadgeCheck className={cn("size-4", ev ? "text-ev-bright" : "text-tata-bright")} aria-hidden />
                    Authorised TATA Motors dealer · Kolkata
                  </p>
                  <motion.div key={slide.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
                    <p className={cn("eyebrow", ev ? "text-ev-bright" : "text-tata-bright")}>{slide.eyebrow}</p>
                    <p className="font-display mt-1.5 text-2xl leading-tight font-extrabold">{slide.title}</p>
                    {price ? (
                      <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-[13px] text-white/70">
                        {slide.vehicle!.priceLabel}
                        <span className="font-display text-[26px] leading-none font-extrabold text-white">
                          {formatLakh(price)}
                          <sup className="ml-0.5 text-[0.55em]">*</sup>
                        </span>
                        <span className="text-[11px] text-white/50">ex-showroom</span>
                      </p>
                    ) : null}
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <Link href={slide.ctaHref} className={buttonClass("light", "sm")}>
                        {slide.ctaLabel}
                        <ArrowRight className="size-3.5" aria-hidden />
                      </Link>
                      {slide.secondaryCtaLabel && slide.secondaryCtaHref && (
                        <Link href={slide.secondaryCtaHref} className={buttonClass("outline-light", "sm")}>{slide.secondaryCtaLabel}</Link>
                      )}
                    </div>
                  </motion.div>

                  {slides.length > 1 && (
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setStopChoice(!stopped)}
                        aria-label={stopped ? "Play banner rotation" : "Pause banner rotation"}
                        className="-ml-1.5 grid size-8 shrink-0 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                      >
                        {stopped ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
                      </button>
                      {/* Each bar sits in a 32px-tall button so it is easy to tap; the bar itself stays 4px. */}
                      <div className="flex items-center" role="tablist" aria-label="Choose banner">
                        {slides.map((s, n) => (
                          <button
                            key={s.id}
                            type="button"
                            role="tab"
                            aria-selected={n === i}
                            aria-label={s.title}
                            onClick={() => setI(n)}
                            className="grid h-8 place-items-center px-1"
                          >
                            <span className="relative block h-1 w-8 overflow-hidden rounded-full bg-white/25">
                              <span
                                className={cn("absolute inset-y-0 left-0 rounded-full bg-white", n === i ? "w-full" : "w-0")}
                                style={n === i && !paused ? { animation: `osl-progress ${INTERVAL}ms linear` } : undefined}
                              />
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Introduction on the same white as the sections below, laid out like their headers, and running straight
          into the quick-action strip. */}
      <div className="border-b border-line bg-white text-ink">
        <div className="container-x grid gap-8 py-14 sm:py-16 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <p className="eyebrow text-tata">TATA OSL Future · Kolkata</p>
            <h1 className="h-section mt-3 max-w-2xl">{headline}</h1>
            <p className="mt-4 max-w-xl text-[15px] leading-7 text-muted">{subline}</p>
          </div>
          <div className="lg:col-span-5">
            <div className="grid gap-3 sm:flex sm:flex-wrap lg:justify-end">
              <Link href="/cars" className={buttonClass("secondary", "lg")}>Explore Cars</Link>
              <Link href="/test-drive" className={buttonClass("primary", "lg")}>Book a Test Drive</Link>
              <Link href="/contact#callback" className={buttonClass("secondary", "lg")}>Enquire Now</Link>
            </div>
            <p className="mt-4 text-xs text-muted lg:text-right">*Ex-showroom prices as published by TATA Motors.</p>
          </div>
        </div>
      </div>
      <style>{`@keyframes osl-progress{from{width:0}to{width:100%}}`}</style>
    </section>
  );
}
