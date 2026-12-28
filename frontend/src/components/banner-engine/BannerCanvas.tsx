"use client";

import type { CSSProperties, ReactNode } from "react";
import "./banner-engine.css";
import { WebGLStage } from "./WebGLStage";
import { DESIGN_ART, type ArtLayer, type DesignArt } from "./art";
import { effectiveBadge, formatBannerDates } from "./data";
import { formatZar } from "@/lib/money";
import { getRecipe, resolveRecipeTokens, type RecipeTokens } from "./recipes";
import type {
  BannerCanvasMode,
  BannerDesignSpec,
  BannerProduct,
  ClusterLayout,
  ShaderPreset,
} from "./types";

/**
 * The single renderer for every new-format banner.
 *
 * The same tree is used on the homepage slot (approx. 220px mobile / 300px
 * desktop), inside the admin editor preview and in the template gallery's
 * mini thumbnails. All dimensions are container-query units, so nothing is
 * measured in JavaScript and a preview always matches the live banner.
 */

export interface BannerCanvasProps {
  spec: BannerDesignSpec;
  /** Resolved products in `productIds` order. Falls back to `spec.products`. */
  products?: BannerProduct[];
  mode?: BannerCanvasMode;
  animate?: boolean;
  className?: string;
  /** Extra content rendered above the banner (e.g. a clickable overlay). */
  children?: ReactNode;
}

/* ------------------------------------------------------------------ */
/*  Colour helpers                                                     */
/* ------------------------------------------------------------------ */

function alpha(color: string, a: number): string {
  const c = (color || "").trim();
  const hex = Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, "0");
  if (/^#[0-9a-f]{6}$/i.test(c)) return `${c}${hex}`;
  if (/^#[0-9a-f]{3}$/i.test(c)) {
    const full = c
      .slice(1)
      .split("")
      .map((ch) => ch + ch)
      .join("");
    return `#${full}${hex}`;
  }
  if (/^rgba?\(/i.test(c)) {
    const body = c.replace(/^rgba?\(/i, "").replace(/\)$/, "");
    const parts = body.split(",").map((p) => p.trim());
    if (parts.length >= 3) return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${a})`;
  }
  return c;
}

/* ------------------------------------------------------------------ */
/*  Backdrop layers                                                    */
/* ------------------------------------------------------------------ */

function Layer({ layer, t, animating }: { layer: ArtLayer; t: RecipeTokens; animating: boolean }): ReactNode {
  switch (layer) {
    case "dots":
      return (
        <div
          className="sp-layer"
          style={{
            backgroundImage: `radial-gradient(${alpha(t.ink, 0.16)} 1.2px, transparent 1.4px)`,
            backgroundSize: "2.4cqw 2.4cqw",
            maskImage: "radial-gradient(ellipse 70% 90% at 76% 50%, #000 10%, transparent 78%)",
            WebkitMaskImage: "radial-gradient(ellipse 70% 90% at 76% 50%, #000 10%, transparent 78%)",
            opacity: 0.8,
          }}
        />
      );
    case "halftone":
      return (
        <div
          className="sp-layer"
          style={{
            backgroundImage: `radial-gradient(circle, ${alpha(t.ink, 0.22)} 0.26cqw, transparent 0.34cqw)`,
            backgroundSize: "1.55cqw 1.55cqw",
            maskImage: "radial-gradient(ellipse 64% 86% at 74% 46%, #000 5%, transparent 74%)",
            WebkitMaskImage: "radial-gradient(ellipse 64% 86% at 74% 46%, #000 5%, transparent 74%)",
            opacity: 0.85,
          }}
        />
      );
    case "sunburst":
      return (
        <div
          className="sp-layer"
          style={{
            background: `repeating-conic-gradient(from -6deg at 76% 52%, ${alpha(t.accent, 0.55)} 0deg 7deg, transparent 7deg 16deg)`,
            maskImage: "radial-gradient(circle at 76% 52%, #000 4%, transparent 66%)",
            WebkitMaskImage: "radial-gradient(circle at 76% 52%, #000 4%, transparent 66%)",
            opacity: 0.7,
          }}
        />
      );
    case "rays":
      return (
        <div
          className="sp-layer"
          style={{
            background: `repeating-conic-gradient(from 10deg at 76% 48%, ${alpha(t.accent2, 0.5)} 0deg 5deg, transparent 5deg 17deg)`,
            maskImage: "radial-gradient(circle at 76% 48%, #000 6%, transparent 64%)",
            WebkitMaskImage: "radial-gradient(circle at 76% 48%, #000 6%, transparent 64%)",
            opacity: 0.62,
          }}
        />
      );
    case "flatGrid":
      return (
        <div
          className="sp-layer"
          style={{
            backgroundImage: `linear-gradient(${alpha(t.ink, 0.16)} 1px, transparent 1px), linear-gradient(90deg, ${alpha(t.ink, 0.16)} 1px, transparent 1px)`,
            backgroundSize: "5cqw 5cqw",
            maskImage: "linear-gradient(90deg, transparent 34%, #000 68%, #000 92%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(90deg, transparent 34%, #000 68%, #000 92%, transparent 100%)",
            opacity: 0.8,
          }}
        />
      );
    case "gridFloor":
      return (
        <div
          className="sp-layer"
          style={{
            top: "auto",
            left: "24%",
            right: "-12%",
            bottom: "-12%",
            height: "70%",
            backgroundImage: `linear-gradient(${alpha(t.accent, 0.6)} 1px, transparent 1px), linear-gradient(90deg, ${alpha(t.accent, 0.6)} 1px, transparent 1px)`,
            backgroundSize: "5.5cqw 5.5cqw",
            transform: "perspective(40cqw) rotateX(64deg)",
            transformOrigin: "50% 100%",
            maskImage: "linear-gradient(to top, #000 6%, transparent 80%)",
            WebkitMaskImage: "linear-gradient(to top, #000 6%, transparent 80%)",
            opacity: 0.55,
          }}
        />
      );
    case "stars":
      return (
        <div
          className="sp-layer"
          style={{
            backgroundImage: `radial-gradient(${alpha(t.ink, 0.7)} 1px, transparent 1.4px), radial-gradient(${alpha(t.accent, 0.55)} 1.2px, transparent 1.6px)`,
            backgroundSize: "13cqw 13cqw, 19cqw 19cqw",
            backgroundPosition: "0 0, 3cqw 5cqw",
            maskImage: "linear-gradient(90deg, transparent 34%, #000 62%)",
            WebkitMaskImage: "linear-gradient(90deg, transparent 34%, #000 62%)",
            opacity: 0.7,
          }}
        />
      );
    case "orbitRings":
      return (
        <div className="sp-layer">
          {[0, 1, 2].map((k) => (
            <span
              key={k}
              className={animating ? "sp-orbit" : undefined}
              style={{
                position: "absolute",
                left: `${72 - k * 4}%`,
                top: `${50 - k * 3}%`,
                width: `${40 + k * 20}%`,
                aspectRatio: "1 / 1",
                transform: "translate(-50%, -50%) rotate(-16deg) scaleY(0.34)",
                borderRadius: "50%",
                border: `1px solid ${alpha(t.accent, 0.42 - k * 0.1)}`,
                animationDuration: `${52 + k * 18}s`,
              }}
            />
          ))}
        </div>
      );
    case "sun":
      return (
        <div
          className="sp-layer"
          style={{
            background: `radial-gradient(circle at 74% 96%, ${t.accent} 0 9cqw, ${alpha(t.accent, 0.4)} 9cqw 11.5cqw, transparent 17cqw)`,
            opacity: 0.9,
          }}
        />
      );
    case "arch":
      return (
        <div className="sp-layer">
          <div
            style={{
              position: "absolute",
              right: "9%",
              bottom: "9%",
              width: "36%",
              height: "76%",
              borderRadius: "999px 999px 0 0",
              background: `linear-gradient(180deg, ${alpha(t.ink, 0.12)}, ${alpha(t.ink, 0.02)})`,
              border: `1px solid ${alpha(t.ink, 0.18)}`,
              boxShadow: `inset 0 0 4cqw ${alpha(t.ink, 0.08)}`,
            }}
          />
        </div>
      );
    case "leafShadow":
      return (
        <div
          className="sp-layer"
          style={{
            background: `radial-gradient(38% 30% at 78% 14%, ${alpha(t.accent2, 0.3)}, transparent 68%), radial-gradient(44% 36% at 62% 80%, ${alpha("#1F4A32", 0.2)}, transparent 72%), radial-gradient(30% 26% at 92% 62%, ${alpha("#1F4A32", 0.16)}, transparent 70%)`,
            filter: "blur(1.3cqw)",
            opacity: 0.95,
          }}
        />
      );
    case "aurora":
      return (
        <div
          className="sp-layer"
          style={{
            background: `radial-gradient(46% 56% at 70% 26%, ${alpha(t.accent, 0.46)}, transparent 70%), radial-gradient(52% 62% at 88% 76%, ${alpha(t.accent2, 0.42)}, transparent 72%), radial-gradient(40% 50% at 56% 62%, ${alpha("#ffffff", 0.24)}, transparent 70%)`,
            filter: "blur(2.4cqw)",
            opacity: 0.95,
          }}
        />
      );
    case "curtain":
      return (
        <div
          className="sp-layer"
          style={{
            background: `repeating-linear-gradient(90deg, ${alpha(t.ink, 0.08)} 0 0.16cqw, transparent 0.16cqw 2.7cqw)`,
            maskImage: "linear-gradient(90deg, transparent 38%, #000 68%, #000 90%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(90deg, transparent 38%, #000 68%, #000 90%, transparent 100%)",
            opacity: 0.9,
          }}
        />
      );
    case "concrete":
      return (
        <div
          className="sp-layer"
          style={{
            background: `repeating-linear-gradient(115deg, ${alpha(t.ink, 0.06)} 0 2px, transparent 2px 7px)`,
            opacity: 0.75,
          }}
        />
      );
    case "shelves":
      return (
        <div
          className="sp-layer"
          style={{
            background: `repeating-linear-gradient(0deg, transparent 0 27%, ${alpha(t.ink, 0.18)} 27% 27.5%, transparent 27.5% 31%)`,
            maskImage: "linear-gradient(90deg, transparent 30%, #000 60%)",
            WebkitMaskImage: "linear-gradient(90deg, transparent 30%, #000 60%)",
          }}
        />
      );
    case "horizon":
      return (
        <div
          className="sp-layer"
          style={{
            top: "auto",
            height: "30%",
            background: `linear-gradient(0deg, ${alpha(t.accent2, 0.46)}, transparent)`,
          }}
        />
      );
    case "ledBoard":
      return (
        <div
          className="sp-layer"
          style={{
            backgroundImage: `linear-gradient(${alpha(t.accent, 0.28)} 1px, transparent 1px), linear-gradient(90deg, ${alpha(t.accent, 0.28)} 1px, transparent 1px)`,
            backgroundSize: "3.4cqw 3.4cqw",
            maskImage: "linear-gradient(90deg, transparent 38%, #000 62%, #000 88%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(90deg, transparent 38%, #000 62%, #000 88%, transparent 100%)",
            opacity: 0.55,
          }}
        />
      );
    case "speedLines":
      return (
        <div
          className="sp-layer"
          style={{
            background: `repeating-linear-gradient(102deg, transparent 0 1.7cqw, ${alpha(t.ink, 0.14)} 1.7cqw 1.84cqw)`,
            maskImage: "linear-gradient(90deg, transparent 36%, #000 66%)",
            WebkitMaskImage: "linear-gradient(90deg, transparent 36%, #000 66%)",
            opacity: 0.7,
          }}
        />
      );
    case "portalGlow":
      return (
        <div
          className="sp-layer"
          style={{
            background: `radial-gradient(46% 72% at 72% 52%, ${alpha(t.accent, 0.46)}, transparent 70%)`,
            filter: "blur(0.6cqw)",
          }}
        />
      );
    case "brutalBlock":
      return (
        <div className="sp-layer">
          <div
            style={{
              position: "absolute",
              right: "6%",
              top: "11%",
              bottom: "14%",
              width: "34%",
              background: t.accent,
              border: `2px solid ${t.ink}`,
              boxShadow: `0.7cqw 0.7cqw 0 ${t.ink}`,
              opacity: 0.88,
            }}
          />
        </div>
      );
    case "box":
      return (
        <div className="sp-layer">
          <div
            style={{
              position: "absolute",
              right: "8%",
              bottom: "14%",
              width: "34%",
              height: "46%",
              transform: "rotate(-5deg)",
              border: `2px solid ${alpha(t.ink, 0.34)}`,
              background: `repeating-linear-gradient(45deg, ${alpha(t.accent, 0.34)} 0 1.1cqw, transparent 1.1cqw 2.2cqw)`,
              borderRadius: "0.6cqw",
              opacity: 0.7,
            }}
          />
        </div>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/*  Product clusters                                                   */
/* ------------------------------------------------------------------ */

interface Slot {
  x: number;
  bottom: number;
  h: number;
  z: number;
  rot: number;
}

const SLOTS: Record<ClusterLayout, Record<number, Slot[]>> = {
  arc: {
    1: [{ x: 52, bottom: 17, h: 62, z: 2, rot: 0 }],
    2: [
      { x: 36, bottom: 19, h: 50, z: 1, rot: -5 },
      { x: 68, bottom: 15, h: 60, z: 2, rot: 4 },
    ],
    3: [
      { x: 22, bottom: 20, h: 44, z: 1, rot: -7 },
      { x: 80, bottom: 19, h: 46, z: 2, rot: 6 },
      { x: 51, bottom: 14, h: 60, z: 3, rot: 0 },
    ],
    4: [
      { x: 15, bottom: 21, h: 42, z: 1, rot: -8 },
      { x: 38, bottom: 15, h: 54, z: 3, rot: -2 },
      { x: 63, bottom: 15, h: 56, z: 4, rot: 3 },
      { x: 85, bottom: 21, h: 40, z: 2, rot: 8 },
    ],
    5: [
      { x: 13, bottom: 22, h: 38, z: 1, rot: -9 },
      { x: 31, bottom: 16, h: 47, z: 3, rot: -4 },
      { x: 50, bottom: 13, h: 57, z: 5, rot: 0 },
      { x: 70, bottom: 16, h: 48, z: 4, rot: 4 },
      { x: 87, bottom: 22, h: 37, z: 2, rot: 9 },
    ],
    6: [
      { x: 12, bottom: 23, h: 35, z: 1, rot: -9 },
      { x: 27, bottom: 17, h: 43, z: 3, rot: -5 },
      { x: 43, bottom: 14, h: 51, z: 5, rot: -1 },
      { x: 59, bottom: 14, h: 53, z: 6, rot: 2 },
      { x: 74, bottom: 17, h: 43, z: 4, rot: 5 },
      { x: 88, bottom: 23, h: 35, z: 2, rot: 9 },
    ],
    7: [
      { x: 11, bottom: 24, h: 32, z: 1, rot: -10 },
      { x: 25, bottom: 18, h: 40, z: 3, rot: -6 },
      { x: 38, bottom: 15, h: 46, z: 4, rot: -2 },
      { x: 51, bottom: 13, h: 52, z: 7, rot: 0 },
      { x: 64, bottom: 15, h: 47, z: 5, rot: 2 },
      { x: 77, bottom: 18, h: 40, z: 3, rot: 6 },
      { x: 89, bottom: 24, h: 33, z: 1, rot: 10 },
    ],
  },
  gallery: {
    1: [{ x: 50, bottom: 19, h: 60, z: 2, rot: 0 }],
    2: [
      { x: 33, bottom: 27, h: 48, z: 1, rot: 0 },
      { x: 70, bottom: 17, h: 58, z: 2, rot: 0 },
    ],
    3: [
      { x: 22, bottom: 19, h: 46, z: 1, rot: -2 },
      { x: 52, bottom: 25, h: 52, z: 2, rot: 0 },
      { x: 80, bottom: 17, h: 46, z: 2, rot: 2 },
    ],
    4: [
      { x: 15, bottom: 17, h: 42, z: 1, rot: -3 },
      { x: 40, bottom: 16, h: 54, z: 3, rot: 0 },
      { x: 65, bottom: 23, h: 50, z: 2, rot: 2 },
      { x: 86, bottom: 19, h: 40, z: 1, rot: 3 },
    ],
    5: [
      { x: 14, bottom: 19, h: 38, z: 1, rot: -5 },
      { x: 31, bottom: 19, h: 44, z: 2, rot: -2 },
      { x: 50, bottom: 27, h: 50, z: 4, rot: 0 },
      { x: 70, bottom: 19, h: 44, z: 3, rot: 2 },
      { x: 86, bottom: 19, h: 38, z: 1, rot: 5 },
    ],
    6: [
      { x: 13, bottom: 19, h: 36, z: 1, rot: -5 },
      { x: 29, bottom: 21, h: 42, z: 2, rot: -3 },
      { x: 45, bottom: 25, h: 50, z: 5, rot: -1 },
      { x: 60, bottom: 18, h: 46, z: 3, rot: 2 },
      { x: 75, bottom: 21, h: 42, z: 2, rot: 4 },
      { x: 88, bottom: 19, h: 36, z: 1, rot: 5 },
    ],
    7: [
      { x: 12, bottom: 19, h: 34, z: 1, rot: -6 },
      { x: 25, bottom: 21, h: 40, z: 3, rot: -3 },
      { x: 38, bottom: 17, h: 46, z: 2, rot: 0 },
      { x: 50, bottom: 25, h: 50, z: 5, rot: 0 },
      { x: 62, bottom: 17, h: 48, z: 4, rot: 2 },
      { x: 75, bottom: 21, h: 42, z: 3, rot: 4 },
      { x: 88, bottom: 19, h: 34, z: 1, rot: 6 },
    ],
  },
  lineup: {
    1: [{ x: 50, bottom: 16, h: 62, z: 2, rot: 0 }],
    2: [
      { x: 34, bottom: 16, h: 54, z: 1, rot: -2 },
      { x: 68, bottom: 16, h: 58, z: 2, rot: 2 },
    ],
    3: [
      { x: 20, bottom: 16, h: 46, z: 1, rot: -4 },
      { x: 50, bottom: 15, h: 58, z: 2, rot: 0 },
      { x: 80, bottom: 16, h: 46, z: 2, rot: 4 },
    ],
    4: [
      { x: 14, bottom: 16, h: 44, z: 1, rot: -5 },
      { x: 38, bottom: 16, h: 52, z: 2, rot: -2 },
      { x: 62, bottom: 16, h: 54, z: 2, rot: 2 },
      { x: 86, bottom: 16, h: 44, z: 1, rot: 5 },
    ],
    5: [
      { x: 12, bottom: 17, h: 38, z: 1, rot: -6 },
      { x: 31, bottom: 16, h: 47, z: 2, rot: -3 },
      { x: 50, bottom: 15, h: 54, z: 3, rot: 0 },
      { x: 69, bottom: 16, h: 47, z: 2, rot: 3 },
      { x: 87, bottom: 17, h: 38, z: 1, rot: 6 },
    ],
    6: [
      { x: 12, bottom: 17, h: 36, z: 1, rot: -6 },
      { x: 27, bottom: 15, h: 42, z: 2, rot: -4 },
      { x: 43, bottom: 15, h: 48, z: 3, rot: -1 },
      { x: 58, bottom: 15, h: 48, z: 3, rot: 1 },
      { x: 74, bottom: 15, h: 42, z: 2, rot: 4 },
      { x: 88, bottom: 17, h: 36, z: 1, rot: 6 },
    ],
    7: [
      { x: 12, bottom: 18, h: 32, z: 1, rot: -7 },
      { x: 25, bottom: 16, h: 38, z: 2, rot: -4 },
      { x: 38, bottom: 16, h: 44, z: 3, rot: -2 },
      { x: 51, bottom: 15, h: 48, z: 4, rot: 0 },
      { x: 64, bottom: 16, h: 44, z: 3, rot: 2 },
      { x: 77, bottom: 16, h: 38, z: 2, rot: 4 },
      { x: 88, bottom: 18, h: 32, z: 1, rot: 7 },
    ],
  },
};

function slotsFor(layout: ClusterLayout, count: number): Slot[] {
  const table = SLOTS[layout] ?? SLOTS.arc;
  const n = Math.max(1, Math.min(7, count));
  return table[n] ?? table[Math.max(...Object.keys(table).map(Number))];
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export function BannerCanvas({
  spec,
  products: productsProp,
  mode = "banner",
  animate = true,
  className = "",
  children,
}: BannerCanvasProps) {
  const animating = animate && mode === "banner";
  const recipe = getRecipe(spec.template);
  const base = resolveRecipeTokens(recipe, spec.theme);
  const overrideAccent = spec.accent && /^#[0-9a-f]{3,8}$/i.test(spec.accent) ? spec.accent : null;
  const t: RecipeTokens = overrideAccent
    ? { ...base, accent: overrideAccent, shaderAccent: overrideAccent }
    : base;

  const art: DesignArt = DESIGN_ART[spec.template] ?? DESIGN_ART["sunlit-market"];
  const products = (productsProp ?? spec.products ?? []).filter(Boolean).slice(0, 7);
  const badge = effectiveBadge(spec, products);
  const dateText = formatBannerDates(spec.dates);
  const layout: ClusterLayout = spec.layout ?? t.layout;
  const slots = slotsFor(layout, products.length);
  const plinths = Boolean(art.plinths) && mode === "banner";
  const plinthExtra = plinths ? 6 : 0;
  const sticker = Boolean(art.sticker || (spec.template === "pop-promo" && t.layout !== "lineup"));
  const showReflect = Boolean(t.reflect || art.reflect);
  const ticker = art.ticker ?? (t.ticker ? "band" : null);
  const watermark = art.watermark ?? t.watermark ?? null;
  const brand = art.brand ?? null;
  const copyTone = art.copyTone ?? "plain";
  const shader = (t.shader as ShaderPreset | null) ?? art.shader ?? null;
  const titleLong = (spec.title ?? "").length > 26;
  const sealText = badge?.value ? badge.value.replace(/^up to\s+/i, "") : null;
  const showSeal = Boolean(t.seal && badge && sealText && mode === "banner");
  const showPrices = spec.showPrices !== false;

  const copyWidthNum = Number.parseFloat(t.copyWidth) || 48;
  const stageLeft = Math.max(30, copyWidthNum - 4);

  const style = {
    "--sp-bg": t.bg,
    "--sp-bg2": t.bg2,
    "--sp-ink": t.ink,
    "--sp-ink-soft": t.inkSoft,
    "--sp-accent": t.accent,
    "--sp-accent2": t.accent2,
    "--sp-panel": t.panel,
    "--sp-panel-ink": t.panelInk,
    "--sp-cta-bg": t.ctaBg,
    "--sp-cta-ink": t.ctaInk,
    "--sp-badge-bg": t.badgeBg,
    "--sp-badge-ink": t.badgeInk,
    "--sp-title-font": t.titleFont,
    "--sp-body-font": t.bodyFont,
    "--sp-title-weight": t.titleWeight,
    "--sp-title-style": t.titleStyle,
    "--sp-title-case": t.titleCase,
    "--sp-title-letter": t.titleLetter,
    "--sp-title-line": t.titleLine,
    "--sp-eyebrow-case": t.eyebrowCase,
    "--sp-eyebrow-letter": t.eyebrowLetter,
    "--sp-cta-radius": t.ctaRadius,
    "--sp-cta-case": t.ctaCase,
    "--sp-cta-weight": t.ctaWeight,
    "--sp-badge-radius": t.badgeRadius,
    "--sp-badge-rotate": t.badgeRotate,
    "--sp-copy-w": t.copyWidth,
    "--sp-stage-left": `${stageLeft}%`,
    "--sp-price-bg": t.priceBg,
    "--sp-price-ink": t.priceInk,
    "--title-cqw": t.titleSize.replace("cqw", "") || "4.1",
  } as CSSProperties;

  const tickerLabel =
    ticker === "strip"
      ? ["SPARGS", "SALE", badge?.value || "SHOP NOW", "SAVE TODAY"]
      : ["SPARGS", badge?.value || "WEEKEND SPECIALS", spec.title || "SHOP NOW", dateText || "THIS WEEK ONLY"];

  const showTicker = Boolean(ticker && (badge || spec.title)) && (mode === "banner" || ticker === "strip");

  return (
    <div
      className={`sp-banner ${className}`}
      style={style}
      data-template={spec.template}
      data-tone={recipe.tone}
      data-mode={mode}
      data-animate={animating ? "true" : "false"}
      data-ticker={ticker ?? undefined}
      data-brand={brand ?? undefined}
      data-price-shape={art.priceShape ?? "pill"}
      data-copy-tone={copyTone}
    >
      {/* Base gradient ------------------------------------------------- */}
      <div
        className="sp-bg"
        aria-hidden="true"
        style={{
          background: `linear-gradient(132deg, ${t.bg} 0%, ${t.bg} 34%, ${t.bg2} 100%)`,
        }}
      />

      {/* Animated shader backdrop (banner mode only) ------------------ */}
      {shader && mode === "banner" && (
        <WebGLStage preset={shader} accentHex={t.shaderAccent} secondaryHex={t.shaderSecondary} />
      )}

      {/* CSS art layers + structural art ----------------------------- */}
      <div className="sp-backdrop" aria-hidden="true">
        {(art.layers ?? []).map((layer, i) => (
          <Layer key={`${layer}-${i}`} layer={layer} t={t} animating={animating} />
        ))}

        {art.frame === "portal" && (
          <div
            style={{
              position: "absolute",
              top: "8%",
              bottom: "8%",
              right: "3%",
              left: "39%",
              background: `linear-gradient(140deg, ${t.accent2} 0%, ${t.bg2} 58%, ${t.bg} 100%)`,
              border: `1px solid ${alpha(t.ink, 0.28)}`,
              borderRadius: "2.2cqw",
              clipPath: "polygon(5% 0, 100% 0, 100% 94%, 95% 100%, 0 100%, 0 6%)",
              boxShadow: `inset 0 0 0 0.8cqw ${alpha(t.ink, 0.07)}, 0 2cqw 4cqw ${alpha("#000000", 0.22)}`,
            }}
          />
        )}

        {watermark && (
          <div
            style={{
              position: "absolute",
              right: "2.4cqw",
              bottom: "1.6cqh",
              fontFamily: t.titleFont,
              fontWeight: 900,
              fontSize: "clamp(38px, 19cqh, 140px)",
              lineHeight: 0.8,
              letterSpacing: "-0.05em",
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              color: "transparent",
              WebkitTextStroke: `1px ${alpha(t.ink, 0.26)}`,
              opacity: 0.75,
            }}
          >
            {watermark}
          </div>
        )}
      </div>

      {/* Tone scrim --------------------------------------------------- */}
      <div className="sp-scrim" aria-hidden="true" style={{ background: t.scrim }} />

      {/* Grain -------------------------------------------------------- */}
      {t.grain && (
        <div
          className="sp-grain"
          aria-hidden="true"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
            opacity: 0.2,
            mixBlendMode: "overlay",
          }}
        />
      )}

      {/* Masthead / index bar ---------------------------------------- */}
      {brand === "masthead" && (
        <div className="sp-masthead" aria-hidden="true">
          <span style={{ fontFamily: t.titleFont, fontWeight: 900, fontSize: "clamp(10px, 3.2cqmin, 18px)", letterSpacing: "0.02em" }}>
            SPARGS
          </span>
          <span className="sp-masthead__rule" />
          <span className="sp-masthead__folio">
            {dateText ? `Weekend edition · ${dateText}` : "Weekend edition · In store & online"}
          </span>
        </div>
      )}
      {brand === "index" && (
        <div className="sp-index" aria-hidden="true">
          <strong>NEW</strong>
          <span className="sp-index__rule" />
          <span>SPARGS INDEX / {dateText ?? "THIS WEEK"}</span>
        </div>
      )}

      {/* Letterbox bars ---------------------------------------------- */}
      {art.frame === "letterbox" && mode === "banner" && (
        <>
          <div className="sp-bar sp-bar--top" aria-hidden="true" />
          <div className="sp-bar sp-bar--bottom" aria-hidden="true" />
        </>
      )}

      {/* Product cluster --------------------------------------------- */}
      {products.length > 0 && (
        <div
          className="sp-stage"
          style={t.stageFilter && t.stageFilter !== "none" ? { filter: t.stageFilter } : undefined}
        >
          {products.map((product, i) => {
            const slot = slots[i] ?? slots[slots.length - 1];
            if (!slot) return null;
            const price = typeof product.price === "number" ? product.price : null;
            const was = typeof product.was === "number" ? product.was : null;
            const hasPrice = showPrices && price !== null && price > 0 && mode === "banner";
            const itemStyle = {
              left: `${slot.x}%`,
              bottom: `${slot.bottom + plinthExtra}cqh`,
              height: `${slot.h}%`,
              zIndex: slot.z,
              "--rot": `${slot.rot}deg`,
              "--delay": `${i * 0.55}s`,
              "--plinth-h": plinths ? "5.5cqh" : "0cqh",
            } as CSSProperties;

            return (
              <div
                key={`${product.id}-${i}`}
                className={`sp-item${sticker ? " sp-item--sticker" : ""}`}
                style={itemStyle}
                data-product-id={product.id}
              >
                <div className="sp-item__float">
                  <div className="sp-item__imgwrap">
                    {plinths && <div className="sp-item__plinth" aria-hidden="true" />}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className="sp-item__img"
                      src={product.src}
                      alt=""
                      width={product.width}
                      height={product.height}
                      loading={mode === "thumb" ? "lazy" : "eager"}
                      decoding="async"
                      draggable={false}
                    />
                  </div>
                  <div className="sp-item__shadow" aria-hidden="true" />
                  {showReflect && mode === "banner" && (
                    <div className="sp-item__reflect" aria-hidden="true">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        className="sp-item__reflect-img"
                        src={product.src}
                        alt=""
                        width={product.width}
                        height={product.height}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                      />
                    </div>
                  )}
                </div>
                {hasPrice && (
                  <div className="sp-price">
                    <span>{formatZar(price)}</span>
                    {was !== null && was > price && <span className="sp-price__was">{formatZar(was)}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Copy block --------------------------------------------------- */}
      <div className={`sp-copy sp-copy--${copyTone}`}>
        <div className="sp-copy__inner">
          {(spec.eyebrow || badge) && (
            <div className="sp-kicker">
              {spec.eyebrow && <span className="sp-eyebrow">{spec.eyebrow}</span>}
              {badge && (
                <span className="sp-badge">
                  {badge.value}
                  {badge.label && <span className="sp-badge__label">{badge.label}</span>}
                </span>
              )}
            </div>
          )}

          {spec.title && <h2 className={`sp-title${titleLong ? " sp-title--long" : ""}`}>{spec.title}</h2>}

          {spec.subtitle && <p className="sp-sub">{spec.subtitle}</p>}

          {(spec.cta?.label || dateText) && (
            <div className="sp-actions">
              {spec.cta?.label && (
                <span className="sp-cta">
                  {spec.cta.label}
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path
                      d="M4 10h11M11 5.5 15.5 10 11 14.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              )}
              {dateText && <span className="sp-dates">{dateText}</span>}
            </div>
          )}
        </div>
      </div>

      {/* Seal --------------------------------------------------------- */}
      {showSeal && sealText && (
        <div className="sp-seal" aria-hidden="true">
          <span>{sealText}</span>
        </div>
      )}

      {/* Ticker ------------------------------------------------------- */}
      {showTicker && ticker && (
        <div className="sp-ticker" aria-hidden="true">
          <div className="sp-ticker__track">
            {[...tickerLabel, ...tickerLabel, ...tickerLabel, ...tickerLabel].map((item, i) => (
              <span key={i}>{item}</span>
            ))}
          </div>
        </div>
      )}

      {children}
    </div>
  );
}
