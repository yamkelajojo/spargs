import type { BannerDesignId, ShaderPreset } from "./types";

/**
 * Per-design art direction on top of the colour/typography tokens.
 *
 * Tokens decide colours and type; `DESIGN_ART` decides which backdrop pieces,
 * framing and product-stage treatment make each of the 27 templates feel like
 * its own design (and not just a recolour of its neighbour).
 */

export type ArtLayer =
  | "dots"
  | "halftone"
  | "sunburst"
  | "rays"
  | "flatGrid"
  | "gridFloor"
  | "stars"
  | "orbitRings"
  | "sun"
  | "arch"
  | "leafShadow"
  | "aurora"
  | "curtain"
  | "concrete"
  | "shelves"
  | "horizon"
  | "ledBoard"
  | "speedLines"
  | "portalGlow"
  | "brutalBlock"
  | "box";

export type CopyTone = "plain" | "glass" | "card";

export interface DesignArt {
  /** Backdrop layers in paint order (first = furthest back). */
  layers: ArtLayer[];
  /** Use this shader instead of the token's own `shader` (or when it has none). */
  shader?: ShaderPreset | null;
  copyTone?: CopyTone;
  plinths?: boolean;
  sticker?: boolean;
  reflect?: boolean;
  ticker?: "band" | "strip" | null;
  watermark?: string | null;
  brand?: "masthead" | "index" | null;
  frame?: "portal" | "letterbox" | null;
  priceShape?: "pill" | "tag";
  /** Soft brand logo chevron/wordmark treatment pushed behind the stage. */
  glow?: string | null;
}

export const DESIGN_ART: Record<BannerDesignId, DesignArt> = {
  /* ---------------------------- Studio sets ---------------------------- */
  "obsidian-studio": {
    layers: ["gridFloor", "halftone"],
    plinths: true,
    brand: null,
  },
  "sunlit-market": {
    layers: ["leafShadow", "dots"],
    plinths: true,
  },
  "kinetic-blast": {
    layers: ["sunburst", "halftone"],
    priceShape: "tag",
  },
  "frame-break-portal": {
    layers: ["portalGlow", "speedLines"],
    shader: "portal-beams",
    frame: "portal",
  },
  "prism-pavilion": {
    layers: ["aurora"],
    plinths: true,
  },
  "runway-monolith": {
    layers: ["curtain", "concrete"],
    reflect: true,
  },
  "isometric-arcade": {
    layers: ["shelves", "flatGrid"],
    priceShape: "tag",
  },

  /* ------------------------- Editorial classics ------------------------ */
  "atelier-velvet": {
    layers: ["arch", "curtain"],
    plinths: true,
  },
  broadsheet: {
    layers: ["halftone"],
    ticker: "band",
    brand: "masthead",
    priceShape: "tag",
  },
  "fresh-market-classic": {
    layers: ["aurora", "leafShadow"],
    copyTone: "glass",
  },
  "pop-promo": {
    layers: ["sunburst", "halftone"],
    sticker: true,
    priceShape: "tag",
  },
  cinema: {
    layers: ["portalGlow"],
    frame: "letterbox",
    sticker: false,
  },
  "burst-crate": {
    layers: ["rays", "halftone"],
    priceShape: "tag",
  },
  "runway-spotlight": {
    layers: ["portalGlow", "curtain"],
    reflect: true,
  },
  "petrol-grid": {
    layers: ["gridFloor", "ledBoard"],
    priceShape: "tag",
  },

  /* -------------------------- Modern graphics -------------------------- */
  "neon-pulse": {
    layers: ["flatGrid", "gridFloor", "portalGlow"],
    watermark: "SPARGS",
    priceShape: "tag",
  },
  "paper-pop": {
    layers: ["halftone", "dots"],
    copyTone: "card",
    sticker: true,
    priceShape: "tag",
  },
  "aurora-glass": {
    layers: ["aurora"],
    copyTone: "glass",
    plinths: true,
  },
  "brutal-grid": {
    layers: ["flatGrid", "brutalBlock"],
    brand: "index",
    watermark: "NEW",
    priceShape: "tag",
  },
  "sunset-market": {
    layers: ["sun", "horizon", "dots"],
    watermark: null,
  },
  "midnight-orbit": {
    layers: ["stars", "orbitRings", "portalGlow"],
    reflect: true,
  },

  /* ------------------------- Signature palettes ------------------------ */
  "signature-atelier": {
    layers: ["arch", "curtain"],
    plinths: true,
  },
  "signature-market": {
    layers: ["leafShadow", "horizon"],
  },
  "signature-megaphone": {
    layers: ["sunburst", "halftone"],
    watermark: "SALE",
    priceShape: "tag",
  },
  "signature-orbit": {
    layers: ["stars", "orbitRings", "portalGlow"],
  },
  "signature-breakout": {
    layers: ["rays", "box", "halftone"],
    ticker: "strip",
    priceShape: "tag",
  },
  "signature-runway": {
    layers: ["portalGlow", "curtain"],
    watermark: "NEW IN",
  },
};
