import type { CartItem, Product, Store, FulfilmentMethod } from '@/types'

/** Result of filtering stores that can serve the whole basket. */
export interface EligibleStoreResult {
  stores: Store[]
  requiredServices: string[]
  canServe: (store: Store) => boolean
}

/** Mechanics for cart line math and store eligibility. */
export class CartService {
  private readonly maxQuantity = 8

  /** Cap a quantity at the per-line maximum. */
  capQuantity(quantity: number): number {
    return Math.min(Math.max(quantity, 0), this.maxQuantity)
  }

  /** Total item count across lines. */
  totalQuantity(items: CartItem[]): number {
    return items.reduce((sum, i) => sum + i.quantity, 0)
  }

  /** Subtotal using each line's effective price. */
  subtotal(items: CartItem[]): number {
    return items.reduce(
      (sum, i) => sum + Number(i.product.effective_price ?? i.product.sale_price ?? i.product.price) * i.quantity,
      0,
    )
  }

  /** Derive the service set this basket requires (grocery/nxiba/fuel/homeware). */
  requiredServices(items: CartItem[]): string[] {
    const services = new Set<string>()
    const allNxiba = items.length > 0 && items.every(i => i.product.department === 'nxiba')
    services.add(allNxiba ? 'nxiba' : 'grocery')

    for (const item of items) {
      const department = item.product.department
      if (department === 'grocery' || department === 'nxiba' || department === 'fuel' || department === 'homeware') {
        services.add(department)
      }
    }

    return Array.from(services)
  }

  /**
   * Filter stores that are active, offer every required service, and can
   * serve every cart line from stock. Lines without per-store stock data
   * don't constrain the list — the server is the final word.
   */
  eligibleStores(
    allStores: Store[],
    items: CartItem[],
    requiredServices?: string[],
  ): Store[] {
    const services = requiredServices ?? this.requiredServices(items)

    return allStores.filter(store => {
      if (!store.is_active) return false

      const offered = store.services?.length ? store.services : ['grocery']
      if (!services.every(service => offered.includes(service))) return false

      return items.every(item =>
        !item.product.stores?.length ||
        item.product.stores.some(
          p => p.id === store.id && p.is_available,
        ),
      )
    })
  }

  /** Validate a fulfilment method value. */
  validFulfilment(method: FulfilmentMethod | string): method is FulfilmentMethod {
    return method === 'delivery' || method === 'pickup'
  }

  /** Build line payload for order placement. */
  linePayload(items: CartItem[]): { product_id: number; quantity: number }[] {
    return items.map(i => ({ product_id: i.product.id, quantity: i.quantity }))
  }
}

export const cartService = new CartService()
