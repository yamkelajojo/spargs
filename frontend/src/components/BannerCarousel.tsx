"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play } from "@/components/icons";
import {
  BannerCanvas,
  fromResolvedProduct,
  type BannerDesignSpec,
  type BannerProduct,
} from "@/components/banner-engine";
import { api } from "@/lib/api";

interface Slide {
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  url?: string;
  bgType: "solid" | "gradient" | "radial";
  colors: string[];
  pattern?: string;
}

interface Banner {
  id: number;
  name: string;
  slides?: Slide[];
  /** New-format designed banner. Legacy banners only have `slides`. */
  design?: BannerDesignSpec | null;
  special_id?: number | null;
  special?: { id: number; slug: string; title: string } | null;
}

interface BannerCarouselProps {
  banners: Banner[];
}

function slideCount(banner: Banner): number {
  if (banner.design) return 1;
  return banner.slides?.length ?? 0;
}

function isRenderable(banner: Banner): boolean {
  return Boolean(banner.design?.title) || slideCount(banner) > 0;
}

export function BannerCarousel({ banners }: BannerCarouselProps) {
  const [currentBanner, setCurrentBanner] = useState(0);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const trackedViews = useRef<Set<number>>(new Set());

  const activeBanners = useMemo(
    () => banners.filter(isRenderable),
    [banners],
  );

  const totalSlides = slideCount(activeBanners[currentBanner] ?? { id: 0, name: "" });

  // The banner list is operator-controlled: a banner can be unpublished (or its
  // slides trimmed) while a visitor is parked on one of them. Without these
  // guards the stale index points past the end of the list and the component
  // returns null - the homepage hero silently disappears until someone clicks.
  useEffect(() => {
    if (activeBanners.length === 0) return;
    if (currentBanner > activeBanners.length - 1) setCurrentBanner(0);
  }, [activeBanners.length, currentBanner]);

  useEffect(() => {
    if (totalSlides === 0) return;
    if (currentSlide > totalSlides - 1) setCurrentSlide(0);
  }, [totalSlides, currentSlide]);

  const goNext = useCallback(() => {
    if (activeBanners.length === 0) return;
    if (currentSlide < totalSlides - 1) {
      setCurrentSlide((prev) => prev + 1);
    } else {
      setCurrentBanner((b) => (b + 1) % activeBanners.length);
      setCurrentSlide(0);
    }
  }, [currentSlide, totalSlides, activeBanners.length]);

  const goPrev = useCallback(() => {
    if (activeBanners.length === 0) return;
    if (currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
    } else {
      const prevBanner =
        currentBanner === 0 ? activeBanners.length - 1 : currentBanner - 1;
      const prevSlides = slideCount(activeBanners[prevBanner]);
      setCurrentBanner(prevBanner);
      setCurrentSlide(prevSlides > 0 ? prevSlides - 1 : 0);
    }
  }, [currentSlide, currentBanner, activeBanners]);

  useEffect(() => {
    if (activeBanners.length === 0 || paused) return;

    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mql.matches) return;

    const timer = setInterval(goNext, 5000);
    return () => clearInterval(timer);
  }, [goNext, activeBanners.length, paused]);

  const banner = activeBanners[currentBanner];

  // Anonymous impression counter: once per banner per page visit. Banners
  // carry their own sale/product links, so no shopper identity is involved.
  const activeBannerId = banner?.id;
  useEffect(() => {
    if (!activeBannerId) return;
    if (trackedViews.current.has(activeBannerId)) return;
    trackedViews.current.add(activeBannerId);
    void api.trackBannerEvent(activeBannerId, "view").catch(() => {});
  }, [activeBannerId]);

  const trackClick = useCallback((bannerId: number) => {
    void api.trackBannerEvent(bannerId, "click").catch(() => {});
  }, []);

  const designProducts = useMemo<BannerProduct[]>(() => {
    const raw = banner?.design?.products ?? [];
    const out: BannerProduct[] = [];
    for (const item of raw) {
      const mapped = fromResolvedProduct(item);
      if (mapped) out.push(mapped);
    }
    return out;
  }, [banner]);

  if (activeBanners.length === 0 || !banner) return null;

  const isDesign = Boolean(banner.design);
  const slide = isDesign ? undefined : banner.slides?.[currentSlide];
  if (!isDesign && !slide) return null;

  const goTo = (bannerIdx: number, slideIdx: number) => {
    setCurrentBanner(bannerIdx);
    setCurrentSlide(slideIdx);
  };

  const bgStyle = slide
    ? slide.bgType === "gradient"
      ? { background: `linear-gradient(135deg, ${slide.colors.join(", ")})` }
      : slide.bgType === "radial"
        ? { background: `radial-gradient(circle, ${slide.colors.join(", ")})` }
        : { background: slide.colors[0] }
    : undefined;

  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden"
      style={bgStyle}
      role="region"
      aria-label="Promotional banners"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {isDesign && banner.design ? (
        <div className="relative h-[220px] w-full md:h-[300px]">
          <Link
            href={banner.design.cta?.href || "/products"}
            onClick={() => trackClick(banner.id)}
            aria-label={`${banner.design.title} — ${banner.design.cta?.label ?? "Shop now"}`}
            className="block h-full w-full focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white/70"
          >
            <BannerCanvas
              spec={banner.design}
              products={designProducts}
              animate={!paused}
              className="h-full w-full"
            />
          </Link>
        </div>
      ) : slide ? (
        <>
          {slide.pattern === "dots" && (
            <div
              className="absolute inset-0 opacity-10"
              aria-hidden="true"
              style={{
                backgroundImage:
                  "radial-gradient(circle, white 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />
          )}
          {slide.pattern === "lines" && (
            <div
              className="absolute inset-0 opacity-10"
              aria-hidden="true"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(45deg, transparent, transparent 10px, white 10px, white 11px)",
              }}
            />
          )}
          {slide.pattern === "circles" && (
            <div
              className="absolute inset-0 opacity-10"
              aria-hidden="true"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 50% 50%, transparent 30%, white 31%, white 32%, transparent 33%)",
                backgroundSize: "40px 40px",
              }}
            />
          )}

          <div className="relative flex min-h-[220px] items-center px-8 py-10 md:min-h-[300px] md:px-16 md:py-12">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentBanner}-${currentSlide}`}
                initial={{ opacity: 0, y: 12, filter: "blur(8px)", scale: 0.98 }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)", scale: 1 }}
                exit={{ opacity: 0, y: -8, filter: "blur(6px)", scale: 0.98 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                {slide.subtitle && (
                  <motion.p
                    initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    transition={{
                      delay: 0.1,
                      duration: 0.4,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="text-white/85 text-sm md:text-base mb-3 font-sans tracking-wide"
                  >
                    {slide.subtitle}
                  </motion.p>
                )}
                <motion.h2
                  initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{
                    delay: 0.15,
                    duration: 0.5,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="text-2xl md:text-4xl font-bold text-white mb-7 font-sans leading-tight tracking-tight"
                >
                  {slide.title}
                </motion.h2>
                {slide.ctaLabel && slide.url && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      delay: 0.25,
                      type: "spring",
                      stiffness: 400,
                      damping: 25,
                    }}
                  >
                    <Link
                      href={slide.url}
                      onClick={() => trackClick(banner.id)}
                      className="inline-flex items-center gap-2 bg-white text-gray-900 px-6 py-3 rounded-button font-semibold hover:bg-white/90 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.15)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.2)] hover:scale-[1.02] active:scale-[0.98] duration-200"
                    >
                      {slide.ctaLabel}
                    </Link>
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </>
      ) : null}

      <div className="absolute left-4 top-1/2 z-20 -translate-y-1/2">
        <motion.button
          whileHover={{ scale: 1.1, backgroundColor: "rgba(0,0,0,0.3)" }}
          whileTap={{ scale: 0.9 }}
          transition={{ type: "spring", stiffness: 400, damping: 20 }}
          onClick={goPrev}
          aria-label="Previous slide"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/20 text-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-white/50"
        >
          <ChevronLeft size={18} strokeWidth={2.5} />
        </motion.button>
      </div>
      <div className="absolute right-4 top-1/2 z-20 -translate-y-1/2">
        <motion.button
          whileHover={{ scale: 1.1, backgroundColor: "rgba(0,0,0,0.3)" }}
          whileTap={{ scale: 0.9 }}
          transition={{ type: "spring", stiffness: 400, damping: 20 }}
          onClick={goNext}
          aria-label="Next slide"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/20 text-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-white/50"
        >
          <ChevronRight size={18} strokeWidth={2.5} />
        </motion.button>
      </div>

      <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Resume autoplay" : "Pause autoplay"}
          className="w-11 h-11 rounded-full bg-black/20 backdrop-blur-md border border-white/10 flex items-center justify-center text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-white/50"
        >
          {paused ? <Play size={14} fill="white" /> : <Pause size={14} />}
        </motion.button>
      </div>

      <div
        className="absolute bottom-4 left-1/2 z-20 flex gap-1 max-w-[calc(100%-6rem)] -translate-x-1/2 overflow-x-auto py-2"
        role="tablist"
        aria-label="Banner slides"
      >
        {activeBanners.map((b, bi) =>
          Array.from({ length: slideCount(b) }).map((_, si) => {
            const isActive = bi === currentBanner && si === currentSlide;
            return (
              <motion.button
                key={`${bi}-${si}`}
                onClick={() => goTo(bi, si)}
                role="tab"
                aria-selected={isActive}
                aria-label={`Slide ${si + 1} of banner ${bi + 1}`}
                whileTap={{ scale: 0.9 }}
                className="group flex items-center justify-center min-w-10 min-h-10 shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-white/50"
              >
                <motion.span
                  animate={{ width: isActive ? 20 : 8 }}
                  transition={{ type: "spring", stiffness: 500, damping: 25 }}
                  className={`block h-2 rounded-full ${
                    isActive
                      ? "bg-white shadow-[0_1px_4px_rgba(0,0,0,0.2)]"
                      : "bg-white/40 group-hover:bg-white/60"
                  }`}
                />
              </motion.button>
            );
          }),
        )}
      </div>
    </div>
  );
}
