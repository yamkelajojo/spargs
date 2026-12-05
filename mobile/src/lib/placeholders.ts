/**
 * Placeholder registry (mobile) — mirrors frontend/src/lib/placeholders.ts.
 * See docs/PLACEHOLDERS.md. Product imagery falls back to the bundled
 * placeholder.png; service surfaces use the same branded SVGs via the web
 * build and the bundled PNG on native.
 */
export const PRODUCT_PLACEHOLDER = require('../../assets/placeholder.png');

export const PLACEHOLDERS = {
  product: PRODUCT_PLACEHOLDER,
  category: PRODUCT_PLACEHOLDER,
  empty: PRODUCT_PLACEHOLDER,
  avatar: PRODUCT_PLACEHOLDER,
  banner: PRODUCT_PLACEHOLDER,
  hero: PRODUCT_PLACEHOLDER,
  store: PRODUCT_PLACEHOLDER,
  grocery: PRODUCT_PLACEHOLDER,
  express: PRODUCT_PLACEHOLDER,
  nxiba: PRODUCT_PLACEHOLDER,
  fuel: PRODUCT_PLACEHOLDER,
} as const;

export type PlaceholderKey = keyof typeof PLACEHOLDERS;

export function placeholderForService(service: string | null | undefined) {
  if (!service) return PLACEHOLDERS.grocery;
  return (PLACEHOLDERS as Record<string, unknown>)[service] ?? PLACEHOLDERS.grocery;
}

export function isPlaceholder(src: string | null | undefined): boolean {
  if (!src) return true;
  return src.includes('placeholder') || src.includes('/images/placeholders/');
}
