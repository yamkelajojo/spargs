import rawCutouts from "./cutouts.json";
import type {
  BannerDesignBadge,
  BannerDesignDates,
  BannerDesignId,
  BannerDesignSpec,
  BannerProduct,
} from "./types";
import { BANNER_RECIPES, defaultThemeFor, getRecipe } from "./recipes";
import { formatDate, toDate } from "@/lib/dates";

/**
 * Runtime helpers for the banner engine: the cutout manifest, live pricing
 * enrichment, live discount badges, date copy and sample specs for previews.
 */

export interface CutoutRecord {
  id: string | number;
  slug: string;
  name: string;
  category: string;
  department: string;
  ageRestricted: boolean;
  src: string;
  width: number;
  height: number;
  aspect: number;
  footprint: [number, number];
  size: number;
  color: string;
  method: string;
}

export const CUTOUTS = rawCutouts as unknown as Record<string, CutoutRecord>;

export function getCutout(id: string | number | null | undefined): CutoutRecord | undefined {
  if (id === null || id === undefined) return undefined;
  return CUTOUTS[String(id)];
}

/** Convert a price-ish value to a finite number, or null when unusable. */
export function toPrice(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

export function percentOff(price: number | null | undefined, was: number | null | undefined): number {
  if (price == null || was == null) return 0;
  if (!(was > 0) || !(price >= 0) || price >= was) return 0;
  return Math.round(((was - price) / was) * 100);
}

/** Merge cutout metadata (src, intrinsic size, colour) onto a product record. */
function withCutout<T extends { id: string | number }>(
  product: T,
  cutout?: CutoutRecord,
): (T & BannerProduct) | null {
  const c = cutout ?? getCutout(product.id);
  if (!c) return null;
  return {
    ...product,
    src: c.src,
    width: c.width,
    height: c.height,
    aspect: c.aspect,
    footprint: c.footprint,
    size: c.size,
    color: c.color,
    category: c.category,
  } as T & BannerProduct;
}

/** Shape of a catalogue Product returned by /api/products. */
export interface CatalogProductLike {
  id: number | string;
  name: string;
  slug?: string | null;
  price?: string | number | null;
  sale_price?: string | number | null;
  effective_price?: string | number | null;
  unit?: string | null;
  department?: string | null;
  age_restricted?: boolean;
  cutout_image?: string | null;
  cutout_metadata?: { width?: number; height?: number; aspect_ratio?: number; footprint_ratio?: number; color?: string; cutout_method?: string } | null;
  category?: { slug?: string | null } | null;
}

/**
 * Turn a catalogue product into a stage-ready banner product using the live
 * effective price the API computed. Returns null when the product has no
 * real cutout (so the picker only offers products that will look right).
 */
export function fromCatalogProduct(raw: CatalogProductLike): BannerProduct | null {
  const metadata = raw.cutout_metadata ?? {};
  const cutout = getCutout(raw.id) ?? (raw.cutout_image ? {
    id: raw.id,
    slug: raw.slug ?? String(raw.id),
    name: raw.name,
    category: raw.category?.slug ?? 'products',
    department: raw.department ?? 'grocery',
    ageRestricted: Boolean(raw.age_restricted),
    src: raw.cutout_image,
    width: Number(metadata.width) || 400,
    height: Number(metadata.height) || 400,
    aspect: Number(metadata.aspect_ratio) || 1,
    footprint: [0.12, Number(metadata.footprint_ratio) || 0.88] as [number, number],
    size: 26,
    color: metadata.color ?? '#d9d4ca',
    method: metadata.cutout_method ?? 'uploaded',
  } : undefined);
  if (!cutout) return null;
  const base = toPrice(raw.price) ?? 0;
  const effective = toPrice(raw.effective_price);
  const sale = toPrice(raw.sale_price);
  const price = effective ?? (sale !== null && sale < base ? sale : base);
  const was = price < base ? base : null;
  return withCutout(
    {
      id: raw.id,
      name: raw.name,
      slug: raw.slug ?? cutout.slug,
      price,
      was,
      unit: raw.unit ?? null,
      department: raw.department ?? cutout.department,
      ageRestricted: Boolean(raw.age_restricted ?? cutout.ageRestricted),
    },
    cutout,
  );
}

/** Enrich a product resolved by the banner API (price + was are authoritative). */
export function fromResolvedProduct(raw: BannerProduct): BannerProduct | null {
  const dynamic = raw as BannerProduct & { cutout_image?: string | null; cutout_metadata?: CatalogProductLike['cutout_metadata'] };
  const cutout = getCutout(raw.id) ?? (dynamic.cutout_image ? {
    id: raw.id, slug: raw.slug ?? String(raw.id), name: raw.name,
    category: raw.category ?? 'products', department: raw.department ?? 'grocery',
    ageRestricted: Boolean(raw.ageRestricted), src: dynamic.cutout_image,
    width: Number(dynamic.cutout_metadata?.width) || 400,
    height: Number(dynamic.cutout_metadata?.height) || 400,
    aspect: Number(dynamic.cutout_metadata?.aspect_ratio) || 1,
    footprint: [0.12, Number(dynamic.cutout_metadata?.footprint_ratio) || 0.88] as [number, number],
    size: 26, color: dynamic.cutout_metadata?.color ?? '#d9d4ca', method: dynamic.cutout_metadata?.cutout_method ?? 'uploaded',
  } : undefined);
  if (!cutout) return null;
  return withCutout(
    {
      ...raw,
      price: toPrice(raw.price),
      was: toPrice(raw.was),
      slug: raw.slug ?? cutout.slug,
      department: raw.department ?? cutout.department,
      ageRestricted: Boolean(raw.ageRestricted ?? cutout.ageRestricted),
    },
    cutout,
  );
}

/** Resolve a design's `productIds` against a product lookup, keeping order. */
export function resolveDesignProducts(
  spec: BannerDesignSpec,
  lookup: Map<string, BannerProduct> | Record<string, BannerProduct>,
): BannerProduct[] {
  const get = (id: string | number): BannerProduct | undefined =>
    lookup instanceof Map ? lookup.get(String(id)) : lookup[String(id)];
  const seen = new Set<string>();
  const out: BannerProduct[] = [];
  for (const id of spec.productIds ?? []) {
    const key = String(id);
    if (seen.has(key)) continue;
    seen.add(key);
    const p = get(key);
    if (p) out.push(p);
    if (out.length >= 7) break;
  }
  return out;
}

/**
 * Live badge from the products on the banner. Mirrors the backend's
 * computation: highest real discount wins, never an invented number.
 */
export function computeLiveBadge(products: BannerProduct[]): BannerDesignBadge | null {
  let best = 0;
  let discounted = 0;
  for (const p of products) {
    const pct = percentOff(toPrice(p.price), toPrice(p.was));
    if (pct >= 1) discounted += 1;
    if (pct > best) best = pct;
  }
  if (best < 1) return null;
  if (products.length === 1 && discounted === 1) {
    return { value: `${best}% off` };
  }
  return { value: `Up to ${best}% off`, label: "selected items" };
}

/** The badge the banner should actually render (auto badge beats stored copy). */
export function effectiveBadge(spec: BannerDesignSpec, products: BannerProduct[]): BannerDesignBadge | null {
  if (spec.badgeMode === "auto" || !spec.badge?.value) {
    const live = computeLiveBadge(products);
    if (live) return live;
    if (spec.badge?.value) return spec.badge;
    return null;
  }
  return spec.badge;
}

function shortDate(value?: string | null): string | null {
  const date = toDate(value);
  if (!date) return null;
  const full = formatDate(value);
  const currentYear = new Date().getFullYear();
  return date.getFullYear() === currentYear ? full.replace(new RegExp(`\\s${currentYear}$`), "") : full;
}

/** Human copy for the dates block, e.g. "Ends 30 Sep" or "1 – 30 Sep 2026". */
export function formatBannerDates(dates?: BannerDesignDates | null): string | null {
  if (!dates) return null;
  const start = shortDate(dates.start);
  const end = shortDate(dates.end);
  if (start && end) {
    return start === end ? `Ends ${end}` : `${start} – ${end}`;
  }
  if (end) return `Ends ${end}`;
  if (start) return `From ${start}`;
  return null;
}

export function isoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Start a new design spec for a template with sensible defaults. */
export function createEmptySpec(
  template: BannerDesignId,
  overrides: Partial<BannerDesignSpec> = {},
): BannerDesignSpec {
  const recipe = getRecipe(template);
  return {
    version: 1,
    template,
    theme: defaultThemeFor(recipe),
    eyebrow: "",
    title: "",
    subtitle: "",
    badge: null,
    badgeMode: "auto",
    dates: null,
    cta: { label: "Shop now", href: "/products" },
    productIds: [],
    layout: undefined,
    accent: null,
    showPrices: true,
    ...overrides,
  };
}

/** Deep-clone a spec so editor state never mutates cached API data. */
export function cloneSpec(spec: BannerDesignSpec): BannerDesignSpec {
  return {
    ...spec,
    badge: spec.badge ? { ...spec.badge } : null,
    dates: spec.dates ? { ...spec.dates } : null,
    cta: { ...spec.cta },
    productIds: [...(spec.productIds ?? [])],
    products: spec.products ? spec.products.map((p) => ({ ...p })) : undefined,
  };
}

/* ------------------------------------------------------------------ */
/*  Sample content for the template gallery                            */
/* ------------------------------------------------------------------ */

const NXIBA_TEMPLATES = new Set<BannerDesignId>([
  "runway-monolith",
  "runway-spotlight",
  "signature-runway",
  "atelier-velvet",
  "signature-atelier",
  "midnight-orbit",
  "signature-orbit",
]);

const FRESH_TEMPLATES = new Set<BannerDesignId>([
  "sunlit-market",
  "fresh-market-classic",
  "signature-market",
  "paper-pop",
  "aurora-glass",
  "sunset-market",
]);

const SALE_TEMPLATES = new Set<BannerDesignId>([
  "kinetic-blast",
  "pop-promo",
  "burst-crate",
  "signature-megaphone",
  "signature-breakout",
  "neon-pulse",
  "brutal-grid",
  "obsidian-studio",
  "frame-break-portal",
  "isometric-arcade",
  "prism-pavilion",
  "broadsheet",
  "cinema",
]);

const SAMPLE_COPY: Record<string, { eyebrow: string; title: string; subtitle: string; badge: string; cta: string }> = {
  nxiba: {
    eyebrow: "Nxiba · New in",
    title: "New season fits",
    subtitle: "Fresh cuts and everyday staples for the whole family.",
    badge: "Up to 30% off",
    cta: "Shop Nxiba",
  },
  fresh: {
    eyebrow: "Market day",
    title: "Fresh picks, low prices",
    subtitle: "Farm-fresh fruit & veg, picked for the week ahead.",
    badge: "Up to 25% off",
    cta: "Shop fresh",
  },
  sale: {
    eyebrow: "This week only",
    title: "Big weekend deals",
    subtitle: "Stock up on the favourites and save across the store.",
    badge: "Up to 35% off",
    cta: "Shop the sale",
  },
  default: {
    eyebrow: "Spargs specials",
    title: "Weekend favourites",
    subtitle: "The good stuff, for a little less this week.",
    badge: "Up to 30% off",
    cta: "Shop now",
  },
};

export function sampleCategoryFor(template: BannerDesignId): keyof typeof SAMPLE_COPY {
  if (template === "petrol-grid") return "sale";
  if (NXIBA_TEMPLATES.has(template)) return "nxiba";
  if (FRESH_TEMPLATES.has(template)) return "fresh";
  if (SALE_TEMPLATES.has(template)) return "sale";
  return "default";
}

/** Pick a varied handful of real products for a template preview. */
export function pickSampleProducts(
  pool: BannerProduct[],
  template: BannerDesignId,
  count = 4,
): BannerProduct[] {
  const cat = sampleCategoryFor(template);
  const wantsNxiba = cat === "nxiba";
  const wantsFresh = cat === "fresh";
  const isNxiba = (p: BannerProduct) => (p.category ?? "").startsWith("nxiba");
  const freshCats = new Set(["fruits-vegetables", "dairy-eggs", "bakery", "ready-meals-deli", "meat-poultry"]);

  let candidates = pool.filter((p) => {
    if (!p.src) return false;
    if (wantsNxiba) return isNxiba(p);
    if (wantsFresh) return freshCats.has(p.category ?? "");
    return true;
  });
  if (candidates.length < count) candidates = pool.filter((p) => !p.ageRestricted);

  // Spread across categories so the cluster does not show five of the same
  // bottle: take the first of each new category, then top up.
  const picked: BannerProduct[] = [];
  const usedCats = new Set<string>();
  for (const p of candidates) {
    if (picked.length >= count) break;
    if (usedCats.has(p.category ?? "")) continue;
    usedCats.add(p.category ?? "");
    picked.push(p);
  }
  for (const p of candidates) {
    if (picked.length >= count) break;
    if (!picked.some((x) => String(x.id) === String(p.id))) picked.push(p);
  }
  return picked;
}

/**
 * A complete, realistic preview spec for a template (used in the gallery and
 * when starting a fresh banner from a template).
 */
export function buildSampleSpec(
  template: BannerDesignId,
  pool: BannerProduct[],
  theme?: string | null,
): BannerDesignSpec {
  const recipe = getRecipe(template);
  const copy = SAMPLE_COPY[sampleCategoryFor(template)];
  const products = pickSampleProducts(pool, template, template === "broadsheet" || template === "brutal-grid" ? 5 : 4);
  const badge = computeLiveBadge(products) ?? { value: copy.badge, label: "selected items" };
  const end = new Date();
  end.setDate(end.getDate() + 12);
  const start = new Date();
  return createEmptySpec(template, {
    theme: theme ?? defaultThemeFor(recipe),
    eyebrow: copy.eyebrow,
    title: copy.title,
    subtitle: copy.subtitle,
    badge: products.length ? badge : { value: copy.badge, label: "selected items" },
    badgeMode: "auto",
    dates: { start: isoDate(start), end: isoDate(end) },
    cta: { label: copy.cta, href: "/products" },
    productIds: products.map((p) => p.id),
    showPrices: true,
  });
}

/** Sensible default template for a sale / product set. */
export function suggestTemplateForProducts(
  products: { category: string; department?: string | null }[],
): BannerDesignId {
  if (products.length === 0) return "sunlit-market";
  const nxiba = products.filter((p) => p.category.startsWith("nxiba")).length;
  const fuel = products.filter((p) => p.category === "fuel" || p.department === "fuel").length;
  if (nxiba >= Math.ceil(products.length / 2)) return "runway-monolith";
  if (fuel >= Math.ceil(products.length / 2)) return "petrol-grid";
  return "sunlit-market";
}

/** Every palette option a template exposes (used by the editor Advanced panel). */
export function templateThemeOptions(template: BannerDesignId) {
  return Object.keys(BANNER_RECIPES[template].palettes).map((key) => ({
    key,
    meta: BANNER_RECIPES[template].themeMeta?.find((t) => t.key === key),
  }));
}
