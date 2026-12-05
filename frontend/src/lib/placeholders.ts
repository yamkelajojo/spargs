/**
 * Placeholder registry — every image the app can show before real Spargs
 * photography arrives. See docs/PLACEHOLDERS.md for the replacement checklist.
 *
 * Rules:
 * - Product imagery always falls back to the raster
 *   `/products/product-placeholder.webp` (SafeImage / MediaService contract).
 *   Raster, not SVG: next/image rejects SVG without dangerouslyAllowSVG.
 * - Service / store / hero / banner surfaces use the branded SVG
 *   placeholders under `/images/placeholders/` and `/images/services/`.
 *   Drop a real photo at the same path (or update the path here) to replace.
 * - Every record seeded with `data_source = 'placeholder'` must resolve to
 *   one of these paths or a real uploaded file — never a blank card.
 */

export const PRODUCT_PLACEHOLDER = '/products/product-placeholder.webp'

export const PLACEHOLDERS = {
  product: PRODUCT_PLACEHOLDER,
  category: '/images/placeholders/category.svg',
  empty: '/images/placeholders/empty.svg',
  avatar: '/images/placeholders/avatar.svg',
  banner: '/images/placeholders/banner.svg',
  hero: '/images/placeholders/hero.svg',
  store: '/images/placeholders/store.svg',
  grocery: '/images/placeholders/grocery.svg',
  express: '/images/placeholders/express.svg',
  nxiba: '/images/placeholders/nxiba.svg',
  fuel: '/images/placeholders/fuel.svg',
} as const

export type PlaceholderKey = keyof typeof PLACEHOLDERS

export const SERVICE_PLACEHOLDERS: Record<string, string> = {
  grocery: PLACEHOLDERS.grocery,
  express: PLACEHOLDERS.express,
  nxiba: PLACEHOLDERS.nxiba,
  fuel: PLACEHOLDERS.fuel,
  homeware: PLACEHOLDERS.grocery,
}

export function placeholderForService(service: string | null | undefined): string {
  if (!service) return PLACEHOLDERS.grocery
  return SERVICE_PLACEHOLDERS[service] ?? PLACEHOLDERS.grocery
}

export function isPlaceholder(src: string | null | undefined): boolean {
  if (!src) return true
  return (
    src === PRODUCT_PLACEHOLDER ||
    src.includes('/images/placeholders/') ||
    src.includes('/images/services/') ||
    src.includes('product-placeholder')
  )
}
