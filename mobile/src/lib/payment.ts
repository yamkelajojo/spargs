export type OnlinePaymentMethod = 'card' | 'ozow' | 'payfast';

export function isOnlinePaymentMethod(value: unknown): value is OnlinePaymentMethod {
  return value === 'card' || value === 'ozow' || value === 'payfast';
}

/** Provider-appropriate refund summary for an order's stored payment method. */
export function refundedPaymentMessage(paymentMethod: string | null | undefined): string {
  const summary =
    paymentMethod === 'ozow'
      ? 'Your Ozow payment was refunded.'
      : paymentMethod === 'payfast'
        ? 'Your PayFast payment was refunded.'
        : paymentMethod === 'card'
          ? 'Your card payment was refunded.'
          : 'Your payment was refunded.';
  return `The store could not fulfil this order. ${summary}`;
}
