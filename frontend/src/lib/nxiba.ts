import type { Product } from '@/types'

/**
 * Nxiba clothing display service.
 *
 * Each size/colour of a garment is its own product row (sibling SKUs sharing a
 * `variant_group`) so stock, price and the cart work per SKU. Shoppers should
 * not see the same garment five times, and the size should not live in the
 * title — every surface asks this module for the shopper-facing view:
 *
 *   name:  "Nxiba Heritage Tee — Grey / S"  →  "Nxiba Heritage Tee"
 *   sizes: ["Grey / S", "Grey / M", ...]     →  ["S", "M", ...]  →  "S · M · L"
 */

/** One garment style: every size/colour collapsed to a single card. */
export interface NxibaStyle {
  /** Stable key for React lists. */
  id: string
  /** Representative SKU (first variant): image, price, link. */
  product: Product
  /** Title without the size suffix. */
  name: string
  /** Distinct sizes in shelf order, e.g. ["7", "8", "9"]. */
  sizes: string[]
  /** The grey subtitle line: "7 · 8 · 9". */
  sizeLine: string
}

/** "Nxiba Heritage Tee — Grey / S" → "Nxiba Heritage Tee". */
export function nxibaStyleName(product: { name: string; variant_label?: string | null }): string {
  const label = product.variant_label
  const suffix = label ? ` — ${label}` : ''
  if (suffix && product.name.endsWith(suffix)) {
    return product.name.slice(0, -suffix.length).trim()
  }
  return product.name
}

/** "Grey / 7" → "7". Labels without a slash ("One size") stay whole. */
export function nxibaSize(label: string | null | undefined): string {
  const trimmed = (label ?? '').trim()
  if (!trimmed) return ''
  const parts = trimmed.split('/')
  return parts[parts.length - 1].trim() || trimmed
}

/**
 * Collapse sibling SKUs into one style each, keeping shelf order.
 * Products without a `variant_group` stand alone (sized by their label).
 */
export function groupNxibaStyles(products: Product[]): NxibaStyle[] {
  const byGroup = new Map<string, Product[]>()
  for (const product of products) {
    const key = product.variant_group ?? `product-${product.id}`
    const group = byGroup.get(key)
    if (group) group.push(product)
    else byGroup.set(key, [product])
  }

  return Array.from(byGroup, ([key, group]) => {
    const sizes = Array.from(new Set(group.map((item) => nxibaSize(item.variant_label ?? item.unit)).filter(Boolean)))
    return {
      id: key,
      product: group[0],
      name: nxibaStyleName(group[0]),
      sizes,
      sizeLine: sizes.join(' · '),
    }
  })
}
