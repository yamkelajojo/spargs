import type { Product } from '@/types'



/**

 * One place for the storefront's discount arithmetic, mirroring the

 * backend's PricingService/DiscountSettingsService so the admin UI can

 * block a price before the API rejects it, and the storefront can label

 * a saving without waiting for the server.

 */



/** The shopper's final price for a product, whichever rule won. */

export function finalPrice(product: Pick<Product, 'price' | 'sale_price' | 'effective_price' | 'final_price'>): number {

  if (product.final_price != null) return Number(product.final_price)

  if (product.effective_price != null) return Number(product.effective_price)

  if (product.sale_price != null && Number(product.sale_price) < Number(product.price)) return Number(product.sale_price)

  return Number(product.price)

}



/** The price a discount is measured against (the regular shelf price). */

export function originalPrice(product: Pick<Product, 'price' | 'original_price'>): number {

  return product.original_price != null ? Number(product.original_price) : Number(product.price)

}



/** Whole-number percent off, rounded half-up like the backend does. */

export function discountPercent(base: number, final: number): number {

  if (!(base > 0) || final >= base) return 0

  return Math.round(((base - final) / base) * 100)

}



/** Lowest price the store's discount cap still allows for this base price. */

export function minimumPrice(base: number, maxPercent: number): number {

  return Math.round(base * (1 - maxPercent / 100) * 100) / 100

}



/** True when candidate is at or above the cap floor for this base price. */

export function withinCap(base: number, candidate: number, maxPercent: number): boolean {

  return candidate + 0.001 >= minimumPrice(base, maxPercent)

}



/** Saving in Rand between the original and the final price. */

export function savingAmount(product: Product): number {

  const base = originalPrice(product)

  const final = finalPrice(product)

  return base - final > 0.001 ? Math.round((base - final) * 100) / 100 : 0

}



/**

 * The storefront "reason line": which rule produced the price and, for a

 * named sale, what the sale is called. Returns null when nothing is discounted.

 */

export function discountReason(product: Product): string | null {

  const percent = product.discount_percent ?? discountPercent(originalPrice(product), finalPrice(product))

  if (!(percent > 0)) return null

  const source = product.winning_source

  if (source === 'special') {

    return product.sale_name ? `${product.sale_name} — ${percent}% off` : `${percent}% off`

  }

  if (source === 'sale_price') return `Sale price — ${percent}% off`

  return `${percent}% off`

}

