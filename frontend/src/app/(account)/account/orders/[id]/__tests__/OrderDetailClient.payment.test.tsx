import { render, screen, fireEvent } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import React from 'react'
import type { Order } from '@/types'

const state = vi.hoisted(() => ({ order: null as Order | null }))

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}))

vi.mock('motion/react', async () => (await import('@/test/motion-mock')).default)

vi.mock('@/lib/query', () => ({
  useOrder: () => ({ data: state.order, isLoading: false, error: null }),
}))

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: () => ({ isLoading: false }),
}))

vi.mock('@/components/OrderTrackingMap', () => ({
  default: () => null,
}))

import OrderDetailClient from '../OrderDetailClient'
import { api, ApiError } from '@/lib/api'
import { paymentService } from '@/lib/payment-service'

const baseOrder: Order = {
  id: 42,
  order_number: 'CS-42',
  status: 'pending',
  payment_status: 'pending',
  total: 100,
  subtotal: 100,
  delivery_fee: 0,
  fulfilment_method: 'pickup',
  delivery_address: null,
  created_at: '2026-12-30T10:00:00Z',
  payment_method: 'ozow',
  checkout_expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  can_cancel: false,
  items: [],
}

function renderOrder(order: Partial<Order> = {}) {
  state.order = { ...baseOrder, ...order }
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <OrderDetailClient id="42" />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  state.order = null
  vi.spyOn(paymentService, 'runPayment')
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('OrderDetailClient payment retries', () => {
  it('retries with the stored provider and shows the real expired-window error', async () => {
    vi.spyOn(api, 'createPaymentIntent').mockResolvedValue({
      data: {
        provider_intent_id: 'pi_sim_ozow_decline_42',
        client_secret: 'secret',
        status: 'requires_confirmation',
      },
    } as never)
    vi.spyOn(api, 'confirmPaymentIntent').mockRejectedValue(
      new ApiError('The payment window for this order has expired.', 422, {
        message: 'The payment window for this order has expired.',
      }),
    )

    renderOrder({ payment_method: 'ozow' })
    fireEvent.click(screen.getByRole('button', { name: /retry online payment/i }))

    expect(await screen.findByText('The payment window for this order has expired.')).toBeInTheDocument()
    expect(paymentService.runPayment).toHaveBeenCalledWith(42, expect.any(String), '', 'ozow')
  })

  it('shows a provider-specific PayFast refund message when the order was refunded', async () => {
    vi.spyOn(api, 'createPaymentIntent').mockResolvedValue({
      data: {
        provider_intent_id: 'pi_sim_payfast_ok_42',
        client_secret: 'secret',
        status: 'requires_confirmation',
      },
    } as never)
    vi.spyOn(api, 'confirmPaymentIntent').mockResolvedValue({
      data: {
        provider_intent_id: 'pi_sim_payfast_ok_42',
        client_secret: 'secret',
        status: 'refunded',
        last_error: null,
      },
    } as never)

    renderOrder({ payment_method: 'payfast' })
    fireEvent.click(screen.getByRole('button', { name: /retry online payment/i }))

    expect(
      await screen.findByText('The store could not fulfil this order. Your PayFast payment was refunded.'),
    ).toBeInTheDocument()
    expect(paymentService.runPayment).toHaveBeenCalledWith(42, expect.any(String), '', 'payfast')
  })

  it('shows the provider decline reason returned by confirmation', async () => {
    vi.spyOn(api, 'createPaymentIntent').mockResolvedValue({
      data: {
        provider_intent_id: 'pi_sim_ozow_decline_42',
        client_secret: 'secret',
        status: 'requires_confirmation',
      },
    } as never)
    vi.spyOn(api, 'confirmPaymentIntent').mockResolvedValue({
      data: {
        provider_intent_id: 'pi_sim_ozow_decline_42',
        client_secret: 'secret',
        status: 'requires_payment_method',
        last_error: 'The simulated Ozow payment was declined.',
      },
    } as never)

    renderOrder({ payment_method: 'ozow' })
    fireEvent.click(screen.getByRole('button', { name: /retry online payment/i }))

    expect(await screen.findByText('The simulated Ozow payment was declined.')).toBeInTheDocument()
  })

  it('shows the payment-service server failure instead of a generic message', async () => {
    vi.spyOn(api, 'createPaymentIntent').mockResolvedValue({
      data: {
        provider_intent_id: 'pi_sim_payfast_ok_42',
        client_secret: 'secret',
        status: 'requires_confirmation',
      },
    } as never)
    vi.spyOn(api, 'confirmPaymentIntent').mockRejectedValue(
      new ApiError('Payment service unavailable.', 503, { message: 'Payment service unavailable.' }),
    )

    renderOrder({ payment_method: 'payfast' })
    fireEvent.click(screen.getByRole('button', { name: /retry online payment/i }))

    expect(await screen.findByText('Payment service unavailable.')).toBeInTheDocument()
  })
})
