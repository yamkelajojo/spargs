import type { ProductVO } from './product';

/**
 * Nxiba clothing display service (mobile mirror of frontend/src/lib/nxiba.ts).
 *
 * Each size/colour of a garment is its own product row (sibling SKUs sharing
 * a `variant_group`) so stock, price and the cart work per SKU. Shoppers
 * should not see the same garment five times, and the size should not live in
 * the title — every surface asks this module for the shopper-facing view:
 *
 *   name:  "Nxiba Heritage Tee — Grey / S"  →  "Nxiba Heritage Tee"
 *   sizes: ["Grey / S", "Grey / M", ...]     →  ["S", "M", ...]  →  "S · M · L"
 *
 * The collapsed card is returned as the representative ProductVO carrying
 * `displayName` / `displayUnit` / `chooseSize` overrides, so grids keep
 * working with a plain `ProductVO[]`.
 */

/** "Nxiba Heritage Tee — Grey / S" → "Nxiba Heritage Tee". */
export function nxibaStyleName(product: { name: string; variantLabel?: string | null }): string {
  const suffix = product.variantLabel ? ` — ${product.variantLabel}` : '';
  if (suffix && product.name.endsWith(suffix)) {
    return product.name.slice(0, -suffix.length).trim();
  }
  return product.name;
}

/** "Grey / 7" → "7". Labels without a slash ("One size") stay whole. */
export function nxibaSize(label: string | null | undefined): string {
  const trimmed = (label ?? '').trim();
  if (!trimmed) return '';
  const parts = trimmed.split('/');
  return parts[parts.length - 1].trim() || trimmed;
}

/**
 * Collapse Nxiba sibling SKUs into one card per style, keeping shelf order.
 * Every other product passes through untouched, so grocery grids are
 * unaffected (they carry no `variant_group`).
 */
export function groupNxibaStyles(products: ProductVO[]): ProductVO[] {
  const hasNxiba = products.some((p) => p.department === 'nxiba');
  if (!hasNxiba) return products;

  const styles = new Map<string, { name: string; sizes: string[] }>();
  for (const product of products) {
    if (product.department !== 'nxiba') continue;
    const key = product.variantGroup ?? `product-${product.id}`;
    if (styles.has(key)) continue;
    const siblings = products.filter(
      (p) => p.department === 'nxiba' && (p.variantGroup ?? `product-${p.id}`) === key,
    );
    const sizes = Array.from(
      new Set(siblings.map((item) => nxibaSize(item.variantLabel ?? item.unit)).filter(Boolean)),
    );
    styles.set(key, { name: nxibaStyleName(product), sizes });
  }

  const seen = new Set<string>();
  return products.flatMap((product) => {
    if (product.department !== 'nxiba') return [product];
    const key = product.variantGroup ?? `product-${product.id}`;
    if (seen.has(key)) return [];
    seen.add(key);
    const style = styles.get(key);
    if (!style) return [product];
    return [
      {
        ...product,
        displayName: style.name,
        displayUnit: style.sizes.join(' · '),
        chooseSize: style.sizes.length > 1,
      },
    ];
  });
}
