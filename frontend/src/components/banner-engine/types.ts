/**
 * Spargs banner engine - shared contract.
 *
 * One persisted design JSON renders through any of the 27 templates.  Products
 * are stored by id; the API resolves them against live catalogue prices so a
 * banner never shows a stale price or cutout.
 */

export const BANNER_GROUP_IDS = ["studio-sets", "editorial-classics", "modern-graphics", "signature-palettes"] as const;
export type BannerGroupId = (typeof BANNER_GROUP_IDS)[number];

export type BannerDesignId =
  // Studio Sets (7)
  | "obsidian-studio"
  | "sunlit-market"
  | "kinetic-blast"
  | "frame-break-portal"
  | "prism-pavilion"
  | "runway-monolith"
  | "isometric-arcade"
  // Editorial Classics (8)
  | "atelier-velvet"
  | "broadsheet"
  | "fresh-market-classic"
  | "pop-promo"
  | "cinema"
  | "burst-crate"
  | "runway-spotlight"
  | "petrol-grid"
  // Modern Graphics (6)
  | "neon-pulse"
  | "paper-pop"
  | "aurora-glass"
  | "brutal-grid"
  | "sunset-market"
  | "midnight-orbit"
  // Signature Palettes (6 families x 3 palettes)
  | "signature-atelier"
  | "signature-market"
  | "signature-megaphone"
  | "signature-orbit"
  | "signature-breakout"
  | "signature-runway";

export const BANNER_DESIGN_IDS: BannerDesignId[] = [
  "obsidian-studio", "sunlit-market", "kinetic-blast", "frame-break-portal", "prism-pavilion", "runway-monolith", "isometric-arcade",
  "atelier-velvet", "broadsheet", "fresh-market-classic", "pop-promo", "cinema", "burst-crate", "runway-spotlight", "petrol-grid",
  "neon-pulse", "paper-pop", "aurora-glass", "brutal-grid", "sunset-market", "midnight-orbit",
  "signature-atelier", "signature-market", "signature-megaphone", "signature-orbit", "signature-breakout", "signature-runway",
];

export type ClusterLayout = "arc" | "gallery" | "lineup";

export interface BannerDesignBadge {
  value: string;
  label?: string;
}

export interface BannerDesignDates {
  start?: string | null;
  end?: string | null;
}

/** A product stage-ready for the engine. Prices are live values from the API. */
export interface BannerProduct {
  id: string | number;
  name: string;
  slug?: string;
  src: string;
  width?: number;
  height?: number;
  aspect?: number;
  footprint?: [number, number];
  size?: number;
  color?: string;
  /** Current price the shopper pays. */
  price?: number | null;
  /** Original / list price before any discount. */
  was?: number | null;
  unit?: string | null;
  department?: string | null;
  ageRestricted?: boolean;
  /** Catalogue category slug (used only for client-side previews/pickers). */
  category?: string | null;
}

export interface BannerDesignSpec {
  version?: number;
  template: BannerDesignId;
  /** Palette key for the Signature templates. */
  theme?: string | null;
  eyebrow?: string | null;
  title: string;
  subtitle?: string | null;
  badge?: BannerDesignBadge | null;
  /** "auto" (default) derives the badge from the live products; "custom" pins `badge`. */
  badgeMode?: "auto" | "custom";
  dates?: BannerDesignDates | null;
  cta: { label: string; href: string };
  productIds: (string | number)[];
  layout?: ClusterLayout;
  accent?: string | null;
  showPrices?: boolean;
  /** Resolved by the API (or the admin's live catalogue) - never persisted. */
  products?: BannerProduct[];
}

export interface BannerThemeMeta {
  key: string;
  name: string;
  swatches: [string, string, string];
}

export interface BannerDesignMeta {
  id: BannerDesignId;
  name: string;
  group: BannerGroupId;
  blurb: string;
  tags: string[];
  tone: "dark" | "light";
  swatches: [string, string, string];
  themes?: BannerThemeMeta[];
}

export type ShaderPreset =
  | "volumetric-obsidian"
  | "sunlit-dapple"
  | "kinetic-halftone"
  | "portal-beams"
  | "liquid-prism"
  | "runway-curtain"
  | "isometric-grid";

export type BannerCanvasMode = "banner" | "thumb";
