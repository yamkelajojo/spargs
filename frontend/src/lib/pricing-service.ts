import type { PricingConfig } from '@/types'
import { formatZar } from './money'

/** Result of computing delivery fee and free-delivery progress. */
export interface DeliveryPricing {
  fee: number
  threshold: number
  deliveryFee: number
  progress: number
  free: boolean
  moreNeeded: string
}

/** Result of computing order totals. */
export interface OrderTotals {
  subtotal: number
  deliveryFee: number
  discount: number
  total: number
}

/** Result of applying/persisting a promotion quote. */
export interface PromotionQuote {
  code: string
  discountCents: number
  subtotalCents: number
  valid: boolean
}

/** Hook-less service: all inputs explicit, all outputs structured. */
export class PricingService {
  private pricing: PricingConfig | null

  constructor(pricing: PricingConfig | null = null) {
    this.pricing = pricing
  }

  /** Update the server pricing config (called once after /api/pricing resolves). */
  setPricing(pricing: PricingConfig | null): void {
    this.pricing = pricing
  }

  private get freeDeliveryThresholdCents(): number {
    return this.pricing?.free_delivery_threshold_cents ?? 35000
  }

  private get standardDeliveryFeeCents(): number {
    return this.pricing?.delivery_fee_cents ?? 0
  }

  /**
   * Compute delivery fee for a subtotal and fulfilment method.
   * Pickup is always free; delivery is free at/above threshold.
   */
  deliveryPricing(subtotal: number, fulfilment: 'delivery' | 'pickup'): DeliveryPricing {
    const threshold = this.freeDeliveryThresholdCents / 100
    const fee = this.standardDeliveryFeeCents / 100
    const free = fulfilment === 'pickup' || subtotal >= threshold
    const deliveryFee = free ? 0 : fee
    const progress = Math.min(1, subtotal / threshold)
    const moreNeeded = formatZar(Math.max(0, threshold - subtotal))

    return { fee, threshold, deliveryFee, progress, free, moreNeeded }
  }

  /**
   * Compute order totals from subtotal, delivery fee, and discount cents.
   */
  totals(subtotal: number, deliveryFee: number, discountCents: number): OrderTotals {
    const discount = discountCents / 100
    const total = Math.max(0, subtotal + deliveryFee - discount)
    return { subtotal, deliveryFee, discount, total }
  }

  /**
   * Validate a promotion quote against the current subtotal.
   * Returns a structured quote the caller can accept or reject.
   */
  async validatePromotion(
    code: string,
    subtotalCents: number,
    fetchQuote: (input: { code: string; subtotal_cents: number }) => Promise<PromotionQuote>,
  ): Promise<PromotionQuote | { error: string }> {
    try {
      const quote = await fetchQuote({ code, subtotal_cents: subtotalCents })
      return { ...quote, valid: true }
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Could not apply that code.'
      return { error: reason }
    }
  }

  /**
   * Check whether a previously accepted promo still matches the current subtotal.
   * A quote only holds for the subtotal it was computed against.
   */
  promoStillValid(promo: PromotionQuote | null, subtotalCents: number): boolean {
    if (!promo) return true
    return promo.subtotalCents === subtotalCents
  }
}

export const pricingService = new PricingService()
