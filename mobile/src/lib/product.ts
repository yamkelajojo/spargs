import type { ApiProduct, ApiProductVariant, ApiSpecial, ApiStoreAvailability } from './types';
import { effectivePriceCents } from './pricing';

/** Converts a Rand decimal string ("12.50") from the API into whole cents. */
export function toCents(rand: string | number): number {
  const num = typeof rand === 'string' ? parseFloat(rand) : rand;
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export interface StoreAvailabilityVO {
  storeProductId: number;
  id: number;
  name: string;
  slug: string;
  stockQuantity: number;
  /** Sellable units (stock − reserved). Stock checks gate on this, not raw stock. */
  availableQuantity: number;
  isAvailable: boolean;
}

export interface ProductVariantVO {
  id: number;
  name: string;
  slug: string;
  label: string | null;
  unit: string;
  effectivePriceCents: number;
  image: string | null;
  inStock: boolean;
}

export interface ProductVO {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  unit: string;
  categoryId: number;
  categoryName: string | null;
  department?: string | null;
  ageRestricted?: boolean;
  /** Sibling grouping key: every size/colour of one style shares it. */
  variantGroup?: string | null;
  /** "Grey / S" — the size/colour of this specific SKU. */
  variantLabel?: string | null;
  /** Presentation overrides set by the Nxiba style grouping (one card per style). */
  displayName?: string;
  displayUnit?: string;
  /** A style with several sizes must be opened, not blindly added. */
  chooseSize?: boolean;
  variants?: ProductVariantVO[];
  tags: string[];
  cannabinoidProfile?: ApiProduct['cannabinoid_profile'];
  mgPerServing?: number | null;
  servingsPerPack?: number | null;
  ingredients?: string | null;
  allergens?: string | null;
  images: string[];
  basePriceCents: number;
  salePriceCents: number | null;
  collectionPriceCents: number | null;
  effectivePriceCents: number;
  brand: string | null;
  storageTip: string | null;
  keyPoints: string[];
  isFeatured: boolean;
  isActive: boolean;
  stockLabel: string;
  storeCount: number;
  stores: StoreAvailabilityVO[];
}

export function mapProduct(api: ApiProduct): ProductVO {
  const basePriceCents = toCents(api.price);
  const salePriceCents = api.sale_price != null ? toCents(api.sale_price) : null;
  // The discount lives on product_special.pivot.special_price (the API merges
  // pivot columns onto the special object); sale_price on specials is legacy.
  const firstSpecial = api.specials?.[0];
  const specialRaw: string | number | null | undefined =
    firstSpecial == null
      ? null
      : ((firstSpecial as ApiSpecial).special_price ??
         (firstSpecial as unknown as { pivot?: { special_price?: string | number | null } }).pivot?.special_price ??
         firstSpecial.sale_price);
  const collectionPriceCents = specialRaw != null && toCents(specialRaw) > 0 ? toCents(specialRaw) : null;

  const stores = (api.stores ?? []).map((s: ApiStoreAvailability) => ({
    storeProductId: s.store_product_id,
    id: s.id,
    name: s.name,
    slug: s.slug,
    stockQuantity: s.stock_quantity,
    availableQuantity: s.available_quantity ?? s.stock_quantity,
    isAvailable: s.is_available,
  }));

  return {
    id: api.id,
    slug: api.slug,
    name: api.name,
    description: api.description ?? null,
    unit: api.unit,
    categoryId: api.category_id,
    categoryName: api.category?.name ?? null,
    department: api.department ?? null,
    variantGroup: api.variant_group ?? null,
    variantLabel: api.variant_label ?? null,
    ageRestricted: api.age_restricted === true,
    variants: (api.variants ?? []).map((v: ApiProductVariant) => ({
      id: v.id,
      name: v.name,
      slug: v.slug,
      label: v.variant_label,
      unit: v.unit,
      effectivePriceCents: v.effective_price != null && toCents(v.effective_price) >= 0 ? toCents(v.effective_price) : toCents(v.price),
      image: v.image,
      inStock: v.in_stock,
    })),
    tags: api.tags ?? [],
    cannabinoidProfile: api.cannabinoid_profile ?? null,
    mgPerServing: api.mg_per_serving == null ? null : Number(api.mg_per_serving),
    servingsPerPack: api.servings_per_pack ?? null,
    ingredients: api.ingredients ?? null,
    allergens: api.allergens ?? null,
    images: api.images ?? [],
    basePriceCents,
    salePriceCents,
    collectionPriceCents,
    effectivePriceCents:
      api.effective_price != null && toCents(api.effective_price) >= 0
        ? toCents(api.effective_price) // backend already applied the cascade
        : effectivePriceCents({ basePriceCents, salePriceCents, collectionSalePriceCents: collectionPriceCents }),
    brand: api.brand ?? null,
    storageTip: api.storage_tip ?? null,
    keyPoints: api.key_points ?? [],
    isFeatured: api.is_featured,
    isActive: api.is_active,
    stockLabel: api.is_active ? 'In stock' : 'Out of stock',
    storeCount: api.store_count ?? 0,
    stores,
  };
}

export function findStoreAvailability(product: ProductVO, storeId: number | null): StoreAvailabilityVO | undefined {
  if (!storeId) return undefined;
  return product.stores.find((s) => s.id === storeId && s.isAvailable && s.availableQuantity > 0);
}
