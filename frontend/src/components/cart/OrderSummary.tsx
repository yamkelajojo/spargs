'use client'

import AnimatedNumber from '@/components/AnimatedNumber'
import { formatZar } from '@/lib/money'
import { pricingService } from '@/lib/pricing-service'

interface OrderSummaryProps {
  items: { product: { effective_price?: number | null; sale_price?: number | null; price: number }; quantity: number }[]
  fulfilment: 'delivery' | 'pickup'
  promo: { code: string; discountCents: number; subtotalCents: number } | null
  promoInput: string
  promoLoading: boolean
  promoError: string
  onPromoChange: (value: string) => void
  onApplyPromo: () => void
  onRemovePromo: () => void
}

export function OrderSummary({
  items,
  fulfilment,
  promo,
  promoInput,
  promoLoading,
  promoError,
  onPromoChange,
  onApplyPromo,
  onRemovePromo,
}: OrderSummaryProps) {
  const subtotal = items.reduce(
    (sum, i) =>
      sum + Number(i.product.effective_price ?? i.product.sale_price ?? i.product.price) * i.quantity,
    0,
  )

  const { deliveryFee, progress, free, moreNeeded } = pricingService.deliveryPricing(subtotal, fulfilment)

  const discountCents = promo?.discountCents ?? 0
  const { total } = pricingService.totals(subtotal, deliveryFee, discountCents)

  return (
    <div className="bg-white rounded-card border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-5 sm:p-6 sticky top-24">
      <h2 className="font-display text-[15px] font-semibold tracking-tight mb-4">Order Summary</h2>

      <div className="space-y-2.5 text-[13px]">
        <div className="flex justify-between text-gray-500">
          <span>Subtotal</span>
          <span className="tabular-nums font-medium text-gray-900">
            {'R '}<AnimatedNumber value={subtotal} precision={2} format={(v: number) => v.toFixed(2)} />
          </span>
        </div>

        <div className="flex justify-between text-gray-500">
          <span>{fulfilment === 'pickup' ? 'Pickup' : 'Delivery Fee'}</span>
          <span className={deliveryFee === 0 ? 'text-green-600 font-semibold' : 'font-medium text-gray-900'}>
            {deliveryFee === 0 ? 'Free' : formatZar(deliveryFee)}
          </span>
        </div>

        {fulfilment === 'delivery' && (
          <div className="pt-1 pb-0.5 space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${progress >= 1 ? 'bg-green-500' : 'bg-primary'}`}
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="text-[11px] text-gray-500">
              {progress >= 1
                ? '🎉 Free delivery unlocked!'
                : `Add ${moreNeeded} more for free delivery`}
            </p>
          </div>
        )}

        <div className="pt-1 space-y-1.5">
          {promo ? (
            <div className="flex items-center justify-between text-[12px] text-green-700">
              <span className="font-medium">Code {promo.code}</span>
              <span className="flex items-center gap-2">
                <span className="tabular-nums font-semibold">−{formatZar(discountCents / 100)}</span>
                <button
                  type="button"
                  onClick={onRemovePromo}
                  aria-label="Remove promotion code"
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </span>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                value={promoInput}
                onChange={(e) => onPromoChange(e.target.value)}
                placeholder="Promo code"
                aria-label="Promo code"
                className="flex-1 min-w-0 rounded-lg border border-gray-200 px-3 py-1.5 text-[12px] uppercase placeholder:normal-case focus:outline-none focus:border-gray-400"
              />
              <button
                type="button"
                onClick={onApplyPromo}
                disabled={promoLoading || !promoInput.trim()}
                className="rounded-lg bg-gray-900 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-white disabled:opacity-40"
              >
                {promoLoading ? '…' : 'Apply'}
              </button>
            </div>
          )}
          {promoError ? <p className="text-[11px] text-red-600">{promoError}</p> : null}
        </div>

        <div className="border-t border-gray-100 pt-3 mt-3 flex justify-between font-bold text-[15px] tracking-tight">
          <span>Total</span>
          <span className="tabular-nums">
            {'R '}<AnimatedNumber value={total} precision={2} format={(v: number) => v.toFixed(2)} />
          </span>
        </div>
      </div>
    </div>
  )
}

export default OrderSummary
