import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { Product } from '@/types'

/**
 * Cart checkout gate + mobile row layout regressions.
 * - Guests get an animated sign-in modal instead of the old amber banner.
 * - The item row must keep the name readable on phones (the old 5-column row
 *   squeezed it to one character per line — see user screenshot).
 * - Fulfilment toggle: delivery (saved-address prompt) vs store pickup.
 */

const { ApiError, getAddressesMock, createAddressMock, validatePromotionMock, createPaymentIntentMock, confirmPaymentIntentMock, storesState } = vi.hoisted(() => {
  class ApiError extends Error {
    status: number
    payload: unknown
    constructor(message: string, status: number, payload: unknown = null) {
      super(message)
      this.name = 'ApiError'
      this.status = status
      this.payload = payload
    }
  }
  return {
    ApiError,
    getAddressesMock: vi.fn(),
    createAddressMock: vi.fn(),
    validatePromotionMock: vi.fn(),
    createPaymentIntentMock: vi.fn(),
    confirmPaymentIntentMock: vi.fn(),
    // Mirrors the shared ['stores'] cache the component now reads from.
    storesState: { current: [] as Array<Record<string, unknown>> },
  }
})

vi.mock('@/lib/api', () => ({
  ApiError,
  apiErrorReason: () => null,
  api: {
    getAddresses: (...args: unknown[]) => getAddressesMock(...args),
    createAddress: (...args: unknown[]) => createAddressMock(...args),
    validatePromotion: (...args: unknown[]) => validatePromotionMock(...args),
    createPaymentIntent: (...args: unknown[]) => createPaymentIntentMock(...args),
    confirmPaymentIntent: (...args: unknown[]) => confirmPaymentIntentMock(...args),
  },
}))

const push = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}))

vi.mock('motion/react', async () => {
  const mock = (await import('@/test/motion-mock')).default
  return {
    ...mock,
    useSpring: (v: number) => ({ set: () => {}, on: () => () => {}, get: () => v, stop: () => {} }),
    useTransform: (mv: { get: () => number }, fn: (v: number) => string) => fn(mv.get()),
  }
})

const mutateAsync = vi.fn()
vi.mock('@/lib/query', () => ({
  usePlaceOrder: () => ({ mutateAsync, isPending: false }),
  useStores: () => ({ data: storesState.current }),
  usePricing: () => ({ data: { delivery_fee: 0, delivery_fee_cents: 0, free_delivery_threshold: 350, free_delivery_threshold_cents: 35000 } }),
}))

vi.mock('@/lib/delivery-coords', () => ({
  getDeliveryCoords: vi.fn().mockResolvedValue({ latitude: -29.85, longitude: 31.02, usedFallback: false }),
}))

const authState = vi.hoisted(() => ({ authenticated: false }))
vi.mock('@/stores/auth-store', async () => {
  const { create: createSpy } = await Promise.resolve(import('zustand'))
  return {
    useAuthStore: Object.assign(
      createSpy(() => ({
        // Getters so the selector always reads the CURRENT flag, not a
        // snapshot taken when the store was created.
        get user() {
          return authState.authenticated ? { id: 1, name: 'Test' } : null
        },
        get isAuthenticated() {
          return authState.authenticated
        },
        logout: vi.fn(),
      })),
      { getState: () => ({ isAuthenticated: authState.authenticated }) },
    ),
  }
})

import CartClient from '../CartClient'
import { useCartStore } from '@/stores/cart-store'

const product = (over: Partial<Product>): Product => ({
  id: 1,
  category_id: 1,
  name: 'Baby Spinach 500g',
  slug: 'baby-spinach',
  description: null,
  image: null,
  images: null,
  unit: '500g',
  price: 39.99,
  sale_price: null,
  tags: null,
  is_featured: false,
  ...over,
})

const seedCart = (over: Partial<Product> = {}) =>
  useCartStore.setState({
    items: [{ product: product(over), quantity: 2 }],
    total: 79.98,
    itemCount: 2,
  } as never)

function renderCart() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <CartClient />
    </QueryClientProvider>,
  )
}

async function openCheckout() {
  authState.authenticated = true
  renderCart()
  fireEvent.click(screen.getByRole('button', { name: /proceed to checkout/i }))
  await screen.findByRole('group', { name: /fulfilment method/i })
}

beforeEach(() => {
  vi.clearAllMocks()
  authState.authenticated = false
  document.body.style.overflow = ''
  seedCart()
  getAddressesMock.mockResolvedValue({ data: [] })
  storesState.current = [
    { id: 3, name: 'Overport Store', address: '78 Phoenix Highway', is_active: true },
    { id: 5, name: 'Umhlanga Store', address: '12 Lagoon Drive', is_active: false },
  ]
})

describe('CartClient guest checkout gate', () => {
  it('opens the sign-in modal when a guest proceeds to checkout', async () => {
    renderCart()

    fireEvent.click(screen.getByRole('button', { name: /proceed to checkout/i }))

    expect(await screen.findByText('Sign in to check out')).toBeTruthy()
    expect(screen.getByText(/browsing as a guest/i)).toBeTruthy()
    // App download mention (user request)
    expect(screen.getByText(/get the spargs app/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'App Store' })).toHaveAttribute('href', 'https://apps.apple.com/app/spargs')
    expect(screen.getByRole('link', { name: 'Google Play' })).toHaveAttribute('href', 'https://play.google.com/store/apps/details?id=za.co.spargs.mobile')
    // Sign-in link returns to the cart afterwards
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/auth/login?redirect=%2Fcart')
  })

  it('does not show the modal for authenticated users — straight to the checkout form', async () => {
    await openCheckout()

    expect(await screen.findByLabelText(/delivery address/i)).toBeTruthy()
    expect(screen.queryByText('Sign in to check out')).toBeNull()
  })

  it('opens the modal (not the old amber banner) when placing the order returns 401', async () => {
    authState.authenticated = true
    mutateAsync.mockRejectedValue(new ApiError('Unauthenticated.', 401))

    await openCheckout()
    const address = await screen.findByLabelText(/delivery address/i)
    fireEvent.change(address, { target: { value: 'Main Street, Kokstad, 4700' } })
    fireEvent.click(screen.getByRole('button', { name: /place order/i }))

    await waitFor(() => expect(screen.findByText('Sign in to check out')).toBeTruthy())
    expect(screen.queryByText(/session has expired/i)).toBeNull()
  })

  it('closes the modal from the close button', async () => {
    renderCart()
    fireEvent.click(screen.getByRole('button', { name: /proceed to checkout/i }))
    await screen.findByText('Sign in to check out')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByText('Sign in to check out')).toBeNull()
  })
})

describe('CartClient mobile row layout', () => {
  it('groups the line total, stepper and remove control into one right rail so the name keeps its width on phones', () => {
    renderCart()

    const name = screen.getByText('Baby Spinach 500g')
    // Name column allows two lines (line-clamp) instead of a crushed single-line truncate.
    expect(name.className).toContain('line-clamp-2')

    const rail = name.closest('div')!.parentElement!.querySelector(':scope > div:last-child') as HTMLElement
    expect(rail.className).toContain('flex-col') // stacked on mobile…
    expect(rail.className).toContain('sm:flex-row') // …row on larger screens

    // Quantity and line total are animated numbers (rendered values still
    // visible; 79.98 appears twice — line total and summary subtotal).
    expect(screen.getByText('2')).toBeTruthy()
    expect(screen.getAllByText('79.98').length).toBeGreaterThanOrEqual(2)
  })

  it('shows the empty state with a browse action', () => {
    useCartStore.setState({ items: [], total: 0, itemCount: 0 } as never)
    renderCart()

    expect(screen.getByText('Your cart is empty')).toBeTruthy()
    expect(screen.getByRole('link', { name: /browse products/i })).toHaveAttribute('href', '/products')
  })
})

describe('CartClient fulfilment (delivery vs pickup)', () => {
  it('completes a simulated Ozow payment through the existing order checkout', async () => {
    getAddressesMock.mockResolvedValue({ data: [
      { id: 7, label: 'Home', address: '12 Main Street, Kokstad', latitude: -30.5472, longitude: 29.4244, is_default: true },
    ] })
    mutateAsync.mockResolvedValue({
      data: { id: 40, order_number: 'CS-40', payment_status: 'pending' },
      dispatch: { status: 'payment_required', claim_latency_ms: null, rider_id: null, store_id: 3 },
    })
    createPaymentIntentMock.mockResolvedValue({ data: {
      provider_intent_id: 'pi_sim_ozow_ok_40', client_secret: 'sim-secret', status: 'requires_confirmation',
    } })
    confirmPaymentIntentMock.mockResolvedValue({
      data: { provider_intent_id: 'pi_sim_ozow_ok_40', client_secret: 'sim-secret', status: 'succeeded' },
      dispatch: { status: 'assigned', rider_id: 9, store_id: 3 },
    })

    await openCheckout()
    fireEvent.click(screen.getByRole('button', { name: /ozow · simulated/i }))
    fireEvent.click(screen.getByRole('button', { name: /pay & place order/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ payment_method: 'ozow' })))
    await waitFor(() => expect(createPaymentIntentMock).toHaveBeenCalledWith(expect.objectContaining({ order_id: 40 })))
    await waitFor(() => expect(confirmPaymentIntentMock).toHaveBeenCalledWith(expect.objectContaining({ payment_intent_id: 'pi_sim_ozow_ok_40' })))
    expect(await screen.findByRole('heading', { name: 'Order Placed!' })).toBeTruthy()
  })

  it('locks payment choices while the order request is in flight', async () => {
    getAddressesMock.mockResolvedValue({ data: [
      { id: 7, label: 'Home', address: '12 Main Street, Kokstad', latitude: -30.5472, longitude: 29.4244, is_default: true },
    ] })
    let resolveOrder: (value: unknown) => void = () => {}
    mutateAsync.mockImplementation(() => new Promise((resolve) => { resolveOrder = resolve }))
    createPaymentIntentMock.mockResolvedValue({ data: {
      provider_intent_id: 'pi_sim_ozow_ok_40', client_secret: 'sim-secret', status: 'requires_confirmation',
    } })
    confirmPaymentIntentMock.mockResolvedValue({
      data: { provider_intent_id: 'pi_sim_ozow_ok_40', client_secret: 'sim-secret', status: 'succeeded' },
      dispatch: { status: 'assigned', rider_id: 9, store_id: 3 },
    })

    await openCheckout()
    fireEvent.click(screen.getByRole('button', { name: /ozow.*simulated/i }))
    fireEvent.click(screen.getByRole('button', { name: /pay & place order/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalled())
    const payfastButton = screen.getByRole('button', { name: /payfast.*simulated/i })
    expect(payfastButton).toBeDisabled()
    fireEvent.click(payfastButton)
    expect(screen.getByRole('button', { name: /ozow.*simulated/i })).toHaveAttribute('aria-pressed', 'true')
    expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ payment_method: 'ozow' }))

    resolveOrder({
      data: { id: 40, order_number: 'CS-40', payment_method: 'ozow', payment_status: 'pending' },
      dispatch: { status: 'payment_required', claim_latency_ms: null, rider_id: null, store_id: 3 },
    })
    expect(await screen.findByRole('heading', { name: 'Order Placed!' })).toBeTruthy()
  })

  it('uses the stored order method for retry decline and refund messages', async () => {
    getAddressesMock.mockResolvedValue({ data: [
      { id: 7, label: 'Home', address: '12 Main Street, Kokstad', latitude: -30.5472, longitude: 29.4244, is_default: true },
    ] })
    mutateAsync.mockResolvedValue({
      data: { id: 41, order_number: 'CS-41', payment_method: 'payfast', payment_status: 'pending' },
      dispatch: { status: 'payment_required', claim_latency_ms: null, rider_id: null, store_id: 3 },
    })
    createPaymentIntentMock.mockResolvedValue({ data: {
      provider_intent_id: 'pi_sim_payfast_decline_41', client_secret: 'sim-secret', status: 'requires_confirmation',
    } })
    confirmPaymentIntentMock
      .mockResolvedValueOnce({
        data: {
          provider_intent_id: 'pi_sim_payfast_decline_41',
          client_secret: 'sim-secret',
          status: 'requires_payment_method',
          last_error: 'The simulated PayFast payment was declined.',
        },
      })
      .mockResolvedValueOnce({
        data: {
          provider_intent_id: 'pi_sim_payfast_decline_41',
          client_secret: 'sim-secret',
          status: 'refunded',
          last_error: null,
        },
      })

    await openCheckout()
    fireEvent.click(screen.getByRole('button', { name: /ozow.*simulated/i }))
    fireEvent.click(screen.getByRole('button', { name: /pay & place order/i }))

    expect(await screen.findByText('The simulated PayFast payment was declined.')).toBeTruthy()
    expect(screen.getByRole('button', { name: /payfast.*simulated/i })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: /retry payment/i }))

    expect(await screen.findByRole('heading', { name: 'Order Cancelled' })).toBeTruthy()
    expect(
      await screen.findByText(/The store could not fulfil this order\. Your PayFast payment was refunded\./),
    ).toBeTruthy()
    expect(createPaymentIntentMock).toHaveBeenCalledTimes(2)
  })

  it('places groceries and clothing in ONE order — there is no separate Nxiba basket', async () => {
    authState.authenticated = true
    storesState.current = [{ id: 3, name: 'Hub', is_active: true, services: ['grocery', 'nxiba'] }]
    useCartStore.setState({ items: [
      { product: product({ department: 'grocery' }), quantity: 1 },
      { product: product({ id: 2, name: 'Tee', department: 'nxiba', stores: [
        { id: 3, name: 'Hub', slug: 'hub', is_available: true },
      ] }), quantity: 1 },
    ] } as never)
    mutateAsync.mockResolvedValue({ data: { id: 4, order_number: 'TEST-4' }, dispatch: { status: 'pickup' } })
    renderCart()

    // One basket: both lines are listed and there is no tab to switch between.
    expect(screen.getByText('Baby Spinach 500g')).toBeTruthy()
    expect(screen.getByText('Tee')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Nxiba basket' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /proceed to checkout/i }))
    await screen.findByRole('group', { name: /fulfilment method/i })
    fireEvent.click(screen.getByRole('button', { name: /pickup/i }))
    fireEvent.click(screen.getByRole('button', { name: /place order/i }))

    // Both departments ride in the same order; the server derives the
    // services it needs from the items, so no `service` field is sent.
    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      items: [{ product_id: 1, quantity: 1 }, { product_id: 2, quantity: 1 }],
      fulfilment_method: 'pickup', store_id: 3,
    })))
    await waitFor(() => expect(useCartStore.getState().items).toHaveLength(0))
  })

  it('prompts delivery customers with their saved addresses and uses the saved pin for the order', async () => {
    getAddressesMock.mockResolvedValue({ data: [
      { id: 7, label: 'Home', address: '12 Flint Road, Durban', latitude: -29.8123, longitude: 31.0099, is_default: true },
      { id: 9, label: 'Work', address: '45 Umbilo Road, Durban', latitude: -29.8671, longitude: 31.0052, is_default: false },
    ] })
    mutateAsync.mockResolvedValue({
      data: { id: 1, order_number: 'CS-1', payment_status: 'pending' },
      dispatch: { status: 'assigned' },
    })

    await openCheckout()

    // The picker is preselected to the default address — no typing needed.
    // It is now the styled Select: the trigger shows the chosen address.
    const picker = await screen.findByLabelText(/deliver to/i)
    expect(within(picker).getByText(/Home — 12 Flint Road/)).toBeTruthy()
    fireEvent.click(picker)
    expect(screen.getByRole('option', { name: /Home — 12 Flint Road/ })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /place order/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      fulfilment_method: 'delivery',
      delivery_address: '12 Flint Road, Durban',
      delivery_latitude: -29.8123,
      delivery_longitude: 31.0099,
    })))
  })

  it('switching to pickup offers active stores, sends the store id, and clears the cart', async () => {
    mutateAsync.mockResolvedValue({
      data: { id: 2, order_number: 'CS-2', payment_status: 'pending' },
      dispatch: { status: 'pickup' },
    })

    await openCheckout()

    fireEvent.click(screen.getByRole('button', { name: /pickup/i }))

    // The styled Select preselects the first active store and shows it on the
    // trigger — wait for the async store list to land and update the trigger.
    const storeSelect = await screen.findByLabelText(/collect from/i)
    expect(
      await within(storeSelect).findByText(/Overport Store — 78 Phoenix Highway/),
    ).toBeTruthy()
    fireEvent.click(storeSelect)
    // Only ACTIVE stores are offered (Umhlanga is inactive).
    expect(await screen.findByRole('option', { name: /Overport Store — 78 Phoenix Highway/ })).toBeTruthy()
    expect(screen.queryByRole('option', { name: /Umhlanga/ })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /place order/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      fulfilment_method: 'pickup',
      store_id: 3,
    })))
    // A pickup order was accepted — the cart must be cleared even though no
    // rider was assigned (status 'pickup', not 'assigned').
    await waitFor(() => expect(useCartStore.getState().items).toHaveLength(0))
  })

  it('pickup without a store choice is blocked with a message, not a request', async () => {
    storesState.current = []

    await openCheckout()
    fireEvent.click(screen.getByRole('button', { name: /pickup/i }))

    fireEvent.click(screen.getByRole('button', { name: /place order/i }))

    expect(await screen.findByText(/choose a store to collect from/i)).toBeTruthy()
    expect(mutateAsync).not.toHaveBeenCalled()
  })

  it('clears the cart after a delivery order is placed, even when retrying', async () => {
    mutateAsync.mockResolvedValue({
      data: { id: 3, order_number: 'CS-3', payment_status: 'pending' },
      dispatch: { status: 'retrying' },
    })

    await openCheckout()
    const address = await screen.findByLabelText(/delivery address/i)
    fireEvent.change(address, { target: { value: 'Main Street, Kokstad, 4700' } })
    fireEvent.click(screen.getByRole('button', { name: /place order/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalled())
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('offers to save a newly typed address with the order', async () => {
    createAddressMock.mockResolvedValue({ data: { id: 21, label: 'Home' } })
    mutateAsync.mockResolvedValue({
      data: { id: 4, order_number: 'CS-4', payment_status: 'pending' },
      dispatch: { status: 'assigned' },
    })

    await openCheckout()

    const address = screen.getByLabelText(/delivery address/i)
    fireEvent.change(address, { target: { value: 'Main Street, Kokstad, 4700' } })
    fireEvent.mouseDown(screen.getByRole('button', { name: /Main Street, Kokstad, 4700/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /save this address for next time/i }))
    fireEvent.change(screen.getByLabelText(/address label/i), { target: { value: 'Home' } })
    fireEvent.click(screen.getByRole('button', { name: /place order/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      delivery_address: 'Main Street, Kokstad, 4700',
      delivery_latitude: -30.5480759,
      delivery_longitude: 29.4247842,
    })))
    await waitFor(() => expect(createAddressMock).toHaveBeenCalledWith(expect.objectContaining({
      label: 'Home',
      address: 'Main Street, Kokstad, 4700',
      is_default: true,
    })))
  })

  it('does not submit an unrecognized typed address without an explicit location pin', async () => {
    await openCheckout()
    fireEvent.change(screen.getByLabelText(/delivery address/i), {
      target: { value: '12 Umgeni Road, Durban' },
    })
    fireEvent.click(screen.getByRole('button', { name: /place order/i }))

    expect(await screen.findByText(/choose a kokstad suggestion or use your current location/i)).toBeTruthy()
    expect(mutateAsync).not.toHaveBeenCalled()
  })

  it('uses the exact coordinates when the customer explicitly selects current location', async () => {
    mutateAsync.mockResolvedValue({
      data: { id: 5, order_number: 'CS-5', payment_status: 'pending' },
      dispatch: { status: 'assigned' },
    })
    await openCheckout()
    fireEvent.click(screen.getByRole('button', { name: /use my current location/i }))
    await waitFor(() => {
      expect(screen.getByLabelText(/delivery address/i)).toHaveValue('Current location')
    })
    fireEvent.click(screen.getByRole('button', { name: /place order/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      delivery_address: 'Current location',
      delivery_latitude: -29.85,
      delivery_longitude: 31.02,
    })))
  })
})

describe('CartClient promotion code', () => {
  it('quotes the code, shows the discount and sends it with the order', async () => {
    validatePromotionMock.mockResolvedValue({
      valid: true,
      discount_type: 'fixed',
      discount_value: 10,
      discount_cents: 1000,
      new_total_cents: 6998,
      code: 'SAVE10',
    })
    mutateAsync.mockResolvedValue({
      data: { id: 6, order_number: 'CS-6', payment_status: 'pending' },
      dispatch: { status: 'assigned' },
    })

    await openCheckout()
    fireEvent.change(screen.getByLabelText(/promo code/i), { target: { value: 'save10' } })
    fireEvent.click(screen.getByRole('button', { name: /apply/i }))

    expect(await screen.findByText('Code SAVE10')).toBeTruthy()
    expect(validatePromotionMock).toHaveBeenCalledWith({ code: 'save10', subtotal_cents: 7998 })
    expect(screen.getByText('−R 10.00')).toBeTruthy()

    fireEvent.change(screen.getByLabelText(/delivery address/i), { target: { value: 'Main Street, Kokstad, 4700' } })
    fireEvent.click(screen.getByRole('button', { name: /place order/i }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      promotion_code: 'SAVE10',
    })))
  })

  it('shows the server reason when the code is rejected', async () => {
    validatePromotionMock.mockRejectedValue(new ApiError('Minimum order amount not met', 422, { error: 'Minimum order amount not met' }))

    await openCheckout()
    fireEvent.change(screen.getByLabelText(/promo code/i), { target: { value: 'BIG' } })
    fireEvent.click(screen.getByRole('button', { name: /apply/i }))

    expect(await screen.findByText('Minimum order amount not met')).toBeTruthy()
  })
})
