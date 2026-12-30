'use client'

import { useState, useCallback, useImperativeHandle, forwardRef } from 'react'
import { CreditCard } from '@/components/icons'
import { motion } from 'motion/react'
import { Checkbox } from '@/components/ui/checkbox'
import { validateCard, type CardValidation } from '@/lib/payment-service'
import type { PaymentMethod } from '@/types'

interface PaymentSectionRef {
  validateCard: () => CardValidation | null
}

interface PaymentSectionProps {
  paymentMethod: PaymentMethod
  fulfilment: 'delivery' | 'pickup'
  hasAgeRestricted: boolean
  ageConfirmed: boolean
  pendingCardOrder: { order: { order_number: string } } | null
  methodsLocked: boolean
  onPaymentMethodChange: (method: PaymentMethod) => void
  onAgeConfirmChange: (checked: boolean) => void
  onCardChange: (field: 'number' | 'expiry' | 'cvc' | 'name', value: string) => void
  card: { number: string; expiry: string; cvc: string; name: string }
}

const PaymentSection = forwardRef<PaymentSectionRef, PaymentSectionProps>(
  (
    {
      paymentMethod,
      fulfilment,
      hasAgeRestricted,
      ageConfirmed,
      pendingCardOrder,
      methodsLocked,
      onPaymentMethodChange,
      onAgeConfirmChange,
      onCardChange,
      card,
    },
    ref,
  ) => {
    const [cardProblem, setCardProblem] = useState<string | null>(null)
    const lockMethods = methodsLocked || pendingCardOrder !== null

    const handlePaymentMethodChange = useCallback((method: PaymentMethod) => {
      onPaymentMethodChange(method)
      setCardProblem(null)
    }, [onPaymentMethodChange])

    const handleCardChange = useCallback(
      (field: 'number' | 'expiry' | 'cvc' | 'name', value: string) => {
        onCardChange(field, value)
        setCardProblem(null)
      },
      [onCardChange],
    )

    const validate = useCallback((): CardValidation | null => {
      if (paymentMethod !== 'card') return null
      const result = validateCard(card)
      setCardProblem(result.valid ? null : result.problem)
      return result
    }, [paymentMethod, card])

    useImperativeHandle(ref, () => ({ validateCard: validate }))

    return (
      <>
        <fieldset className="pt-1">
          <legend className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wide text-gray-600">Payment</legend>
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-gray-100 p-1" role="group" aria-label="Payment method">
            {([
              { value: 'cash_on_delivery', label: fulfilment === 'pickup' ? 'Pay on collection' : 'Cash on delivery' },
              { value: 'card', label: 'Card · simulated' },
              { value: 'ozow', label: 'Ozow · simulated' },
              { value: 'payfast', label: 'PayFast · simulated' },
            ] as const).map((option) => (
              <motion.button
                key={option.value}
                type="button"
                disabled={lockMethods}
                whileTap={{ scale: 0.96 }}
                aria-pressed={paymentMethod === option.value}
                onClick={() => handlePaymentMethodChange(option.value)}
                className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-[12px] font-semibold tracking-wide transition-all ${
                  paymentMethod === option.value
                    ? 'bg-white text-gray-900 shadow-[0_1px_4px_rgba(0,0,0,0.08)]'
                    : 'text-gray-500 hover:text-gray-700'
                } ${lockMethods ? 'cursor-not-allowed opacity-60' : ''}`}
              >
                {option.value === 'card' && <CreditCard size={13} strokeWidth={2} />}
                {option.label}
              </motion.button>
            ))}
          </div>

          {paymentMethod === 'card' && (
            <div className="mt-2 space-y-2">
              <div>
                <label htmlFor="card-number" className="sr-only">Card number</label>
                <input
                  id="card-number"
                  inputMode="numeric"
                  autoComplete="cc-number"
                  placeholder="Card number"
                  value={card.number}
                  onChange={(e) => handleCardChange('number', e.target.value)}
                  className="w-full rounded-button border border-gray-200 px-3.5 py-2.5 text-[13px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="card-expiry" className="sr-only">Expiry (MM/YY)</label>
                  <input
                    id="card-expiry"
                    inputMode="numeric"
                    autoComplete="cc-exp"
                    placeholder="MM/YY"
                    value={card.expiry}
                    onChange={(e) => handleCardChange('expiry', e.target.value)}
                    className="w-full rounded-button border border-gray-200 px-3.5 py-2.5 text-[13px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div>
                  <label htmlFor="card-cvc" className="sr-only">Security code</label>
                  <input
                    id="card-cvc"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="CVC"
                    value={card.cvc}
                    onChange={(e) => handleCardChange('cvc', e.target.value)}
                    className="w-full rounded-button border border-gray-200 px-3.5 py-2.5 text-[13px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="card-name" className="sr-only">Name on card</label>
                <input
                  id="card-name"
                  autoComplete="cc-name"
                  placeholder="Name on card"
                  value={card.name}
                  onChange={(e) => handleCardChange('name', e.target.value)}
                  className="w-full rounded-button border border-gray-200 px-3.5 py-2.5 text-[13px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
              {cardProblem && <p className="text-[11px] text-red-600">{cardProblem}</p>}
              <p className="text-[11px] leading-relaxed text-gray-500">
                Simulated checkout only. No real charge is made and card details stay in your browser.
                {process.env.NODE_ENV !== 'production' && <> Use <span className="font-mono">4000 0000 0000 0002</span> to test a decline.</>}
              </p>
            </div>
          )}
          {(paymentMethod === 'ozow' || paymentMethod === 'payfast') && (
            <p className="mt-2 rounded-xl bg-blue-50 px-3 py-2 text-xs leading-relaxed text-blue-900">
              This is a simulated {paymentMethod === 'ozow' ? 'Ozow' : 'PayFast'} checkout. No bank connection or real payment will be made.
            </p>
          )}
        </fieldset>

        {pendingCardOrder && (
          <p className="rounded-sm border border-amber-100 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-700">
            Order #{pendingCardOrder.order.order_number} is placed, but payment is still pending.
          </p>
        )}

        {hasAgeRestricted && (
          <label className="flex items-start gap-2 rounded-sm border border-amber-100 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
            <Checkbox
              size="sm"
              className="mt-0.5"
              checked={ageConfirmed}
              onChange={(e) => {
                onAgeConfirmChange(e.target.checked)
                setCardProblem(null)
              }}
            />
            <span>This order contains age-restricted items. I confirm I am 18 or older.</span>
          </label>
        )}
      </>
    )
  },
)

PaymentSection.displayName = 'PaymentSection'

export default PaymentSection
