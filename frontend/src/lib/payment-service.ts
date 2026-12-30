import type { DispatchStatus, PaymentIntentRecord, PaymentMethod } from '@/types'
import { api } from './api'
import { ApiError } from './api'

/** Structured result of creating or confirming a payment intent. */
export interface PaymentIntentResult {
  providerIntentId: string
  clientSecret: string
  status: string
  lastError: string | null
  dispatch?: { status: DispatchStatus; rider_id: number | null; store_id: number | null }
}

/** Validation problem for a card form. */
export interface CardValidation {
  valid: boolean
  problem: string | null
}

export type OnlinePaymentMethod = 'card' | 'ozow' | 'payfast'

export function isOnlinePaymentMethod(value: unknown): value is OnlinePaymentMethod {
  return value === 'card' || value === 'ozow' || value === 'payfast'
}

/** Provider-appropriate refund summary for an order's stored payment method. */
export function refundedPaymentMessage(paymentMethod: string | null | undefined): string {
  const summary = paymentMethod === 'ozow'
    ? 'Your Ozow payment was refunded.'
    : paymentMethod === 'payfast'
      ? 'Your PayFast payment was refunded.'
      : paymentMethod === 'card'
        ? 'Your card payment was refunded.'
        : 'Your payment was refunded.'
  return `The store could not fulfil this order. ${summary}`
}

/** The real payment-service error (expired window, server failure) or decline reason. */
export function paymentFailureMessage(
  result: PaymentIntentResult | { error: string },
  fallback = 'The payment did not go through. Try again.',
): string {
  if ('error' in result) return result.error
  return result.lastError ?? fallback
}

/** Service for Stripe-shaped payment mechanics. Explicit inputs, structured outputs. */
export class PaymentService {
  /** Deterministic idempotency key for a checkout attempt; rotated on decline. */
  newIdempotencyKey(existing?: string | null): string {
    if (existing) return existing
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    return `pay-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }

  /** Validate card number (Luhn), expiry (MM/YY), CVC, name. Public so callers can pre-check before submit. */
  validateCard(card: { number: string; expiry: string; cvc: string; name: string }): CardValidation {
    const digits = card.number.replace(/\D/g, '')

    if (digits.length < 12 || !this.luhnValid(digits)) {
      return { valid: false, problem: 'Enter a valid card number.' }
    }

    if (!this.expiryInFuture(card.expiry)) {
      return { valid: false, problem: 'Enter a valid expiry date (MM/YY).' }
    }

    if (!/^\d{3,4}$/.test(card.cvc.trim())) {
      return { valid: false, problem: 'Enter the 3-digit security code.' }
    }

    if (!card.name.trim()) {
      return { valid: false, problem: 'Enter the name on the card.' }
    }

    return { valid: true, problem: null }
  }

  luhnValid(digits: string): boolean {
    let sum = 0
    let double = false
    for (let i = digits.length - 1; i >= 0; i--) {
      let digit = Number(digits[i])
      if (double) {
        digit *= 2
        if (digit > 9) digit -= 9
      }
      sum += digit
      double = !double
    }
    return sum % 10 === 0
  }

  expiryInFuture(value: string): boolean {
    const match = value.trim().match(/^(\d{2})\s*\/\s*(\d{2})$/)
    if (!match) return false
    const month = Number(match[1])
    if (month < 1 || month > 12) return false
    return new Date(2000 + Number(match[2]), month, 1) > new Date()
  }

  /**
   * Create a payment intent for an order, with an optional test outcome for the
   * simulated gateway. Returns a structured result the caller inspects.
   */
  async createIntent(
    orderId: number,
    idempotencyKey: string,
    testOutcome?: 'success' | 'decline',
  ): Promise<PaymentIntentResult | { error: string }> {
    try {
      const res = await api.createPaymentIntent({
        order_id: orderId,
        idempotency_key: idempotencyKey,
        ...(testOutcome ? { test_outcome: testOutcome } : {}),
      })
      const data = res.data as PaymentIntentRecord
      return {
        providerIntentId: data.provider_intent_id,
        clientSecret: data.client_secret,
        status: data.status,
        lastError: null,
      }
    } catch (err) {
      return { error: err instanceof ApiError ? err.message : 'Payment intent could not be created.' }
    }
  }

  /**
   * Confirm a payment intent. Idempotent: confirming an already-succeeded
   * intent returns it unchanged. Returns structured result.
   */
  async confirmIntent(
    providerIntentId: string,
    clientSecret: string,
  ): Promise<PaymentIntentResult | { error: string }> {
    try {
      const res = await api.confirmPaymentIntent({
        payment_intent_id: providerIntentId,
        client_secret: clientSecret,
      })
      const data = res.data as PaymentIntentRecord
      return {
        providerIntentId: data.provider_intent_id,
        clientSecret: data.client_secret,
        status: data.status,
        lastError: data.last_error ?? null,
        dispatch: (res as typeof res & { dispatch?: PaymentIntentResult['dispatch'] }).dispatch,
      }
    } catch (err) {
      return { error: err instanceof ApiError ? err.message : 'The payment could not be completed.' }
    }
  }

  /** Run create + confirm in sequence. Returns structured outcome. */
  async runPayment(
    orderId: number,
    idempotencyKey: string,
    cardDigits: string,
    paymentMethod: PaymentMethod = 'card',
  ): Promise<{ succeeded: boolean; result: PaymentIntentResult | { error: string } }> {
    const decline = paymentMethod === 'card' && cardDigits.endsWith('0002')
    const created = await this.createIntent(orderId, idempotencyKey, decline ? 'decline' : 'success')
    if ('error' in created) {
      return { succeeded: false, result: created }
    }

    const confirmed = await this.confirmIntent(created.providerIntentId, created.clientSecret)
    if ('error' in confirmed) {
      return { succeeded: false, result: confirmed }
    }

    return { succeeded: confirmed.status === 'succeeded', result: confirmed }
  }
}

export const paymentService = new PaymentService()

/** Standalone card validation — callers can pre-check before submit without instantiating the service. */
export function validateCard(card: { number: string; expiry: string; cvc: string; name: string }): CardValidation {
  const digits = card.number.replace(/\D/g, '')

  if (digits.length < 12 || !paymentService.luhnValid(digits)) {
    return { valid: false, problem: 'Enter a valid card number.' }
  }

  if (!paymentService.expiryInFuture(card.expiry)) {
    return { valid: false, problem: 'Enter a valid expiry date (MM/YY).' }
  }

  if (!/^\d{3,4}$/.test(card.cvc.trim())) {
    return { valid: false, problem: 'Enter the 3-digit security code.' }
  }

  if (!card.name.trim()) {
    return { valid: false, problem: 'Enter the name on the card.' }
  }

  return { valid: true, problem: null }
}
