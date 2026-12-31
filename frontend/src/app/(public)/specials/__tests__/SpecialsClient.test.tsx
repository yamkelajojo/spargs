import { render, screen, fireEvent, waitFor } from '@testing-library/react'

import { describe, it, expect, vi, beforeEach } from 'vitest'

import React from 'react'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { toast } from 'sonner'

import type { Product } from '@/types'

import SpecialsClient from '../SpecialsClient'

/**
 * Public specials listing — "Add sale items to cart" bulk action.

 * Covers the bulk-add flow reworked onto SpecialsClient: one of each available
 * sale product is added, existing cart lines are preserved/increased (capped),
 * variant sales require explicit shopper confirmation, out-of-stock items are
 * skipped without aborting the rest, rapid repeat clicks are ignored while a
 * bulk add is in flight, and empty/unavailable offers show no usable action.
 */

const { useSpecialsMock } = vi.hoisted(() => ({
  useSpecialsMock: vi.fn(),
}))

const { addItem, cartItems } = vi.hoisted(() => ({
  // Mirrors the real cart store's increment + cap so the component's addItem
  // calls produce realistic cart lines that assertions can read back.
  addItem: vi.fn((product: Product, quantity = 1) => {
    const existing = cartItems.find((i) => i.product.id === product.id)
    if (existing) {
      const previous = existing.quantity
      existing.quantity = Math.min(existing.quantity + quantity, 8)
      return { added: existing.quantity > previous, quantity: existing.quantity, limited: existing.quantity >= 8 }
    } else {
      cartItems.push({ product, quantity: Math.min(quantity, 8) })
      return { added: true, quantity: Math.min(quantity, 8), limited: quantity >= 8 }
    }
  }),
  cartItems: [] as Array<{ product: Product; quantity: number }>,
}))

vi.mock('@/lib/query', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>
  return {
    ...actual,
    useSpecials: () => useSpecialsMock(),
    useStores: () => ({ data: [] }),
  }
})

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))

vi.mock('@/stores/cart-store', () => ({
  useCartStore: (selector: (s: { addItem: typeof addItem; items: typeof cartItems }) => unknown) =>
    selector({ addItem, items: cartItems }),
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock('@/lib/cart-events', () => ({
  emitCartAdded: vi.fn(),
}))

vi.mock('motion/react', async () => (await import('@/test/motion-mock')).default)

const product = (over: Partial<Product> = {}): Product => ({
  id: 101,
  category_id: 1,
  name: 'Cola',
  slug: 'cola',
  description: null,
  image: null,
  images: null,
  unit: 'each',
  price: 20,
  sale_price: null,
  tags: null,
  is_featured: false,
  stores: [{ id: 1, name: 'Store', slug: 'store', is_available: true }],
  ...over,
})

const variantProduct = (over: Partial<Product> = {}): Product => ({
  id: 201,
  category_id: 1,
  name: 'Cereal',
  slug: 'cereal',
  description: null,
  image: null,
  images: null,
  unit: 'box',
  price: 40,
  sale_price: null,
  tags: null,
  is_featured: false,
  stores: [{ id: 1, name: 'Store', slug: 'store', is_available: true }],
  variants: [
    {
      id: 301,
      name: 'Cereal 500g',
      slug: 'cereal-500g',
      variant_label: '500g',
      unit: 'box',
      price: 35,
      effective_price: null,
      image: null,
      in_stock: true,
    },
    {
      id: 302,
      name: 'Cereal 1kg',
      slug: 'cereal-1kg',
      variant_label: '1kg',
      unit: 'box',
      price: 60,
      effective_price: null,
      image: null,
      in_stock: true,
    },
  ],
  ...over,
})

const outOfStockProduct = (over: Partial<Product> = {}): Product =>
  product({
    id: 102,
    name: 'Ghost Cola',
    slug: 'ghost-cola',
    stores: [],
    ...over,
  })

const special = (over: Record<string, unknown> = {}) => ({
  id: 1,
  title: 'Weekend Deal',
  slug: 'weekend-deal',
  products: [],
  ...over,
})

function renderSpecials(specials: Record<string, unknown>[] = []) {
  useSpecialsMock.mockReturnValue({ data: specials, isLoading: false, error: null })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <SpecialsClient />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  cartItems.length = 0
})

describe('SpecialsClient bulk add', () => {
  it('adds one of each available sale product to the cart', async () => {
    const cola = product({ id: 101, name: 'Cola' })
    const honey = product({ id: 102, name: 'Wild Honey' })
    renderSpecials([special({ products: [cola, honey] })])
    await screen.findByText('Weekend Deal')

    fireEvent.click(screen.getByRole('button', { name: /Add sale items to cart/ }))

    await waitFor(() => expect(addItem).toHaveBeenCalledTimes(2))
    expect(addItem).toHaveBeenCalledWith(cola)
    expect(addItem).toHaveBeenCalledWith(honey)
    expect(toast.success).toHaveBeenCalledWith(
      expect.stringContaining('2 item'),
      expect.any(Object),
    )
  })

  it('preserves existing cart contents and increases matching quantities, capped at 8', async () => {
    const cola = product({ id: 101, name: 'Cola' })
    cartItems.push({ product: cola, quantity: 3 })
    const honey = product({ id: 102, name: 'Wild Honey' })
    renderSpecials([special({ products: [cola, honey] })])
    await screen.findByText('Weekend Deal')

    fireEvent.click(screen.getByRole('button', { name: /Add sale items to cart/ }))

    await waitFor(() => expect(addItem).toHaveBeenCalledTimes(2))

    // Cola's existing line is preserved (same product identity) and increased by one.
    const colaLine = cartItems.find((i) => i.product.id === 101)
    expect(colaLine).toBeTruthy()
    expect(colaLine!.quantity).toBe(4)

    // Honey is added as a new line.
    expect(cartItems.find((i) => i.product.id === 102)).toBeTruthy()
  })

  it('respects the quantity cap for an existing line', async () => {
    const cola = product({ id: 101, name: 'Cola' })
    cartItems.push({ product: cola, quantity: 8 })
    renderSpecials([special({ products: [cola] })])
    await screen.findByText('Weekend Deal')

    fireEvent.click(screen.getByRole('button', { name: /Add sale items to cart/ }))

    await waitFor(() => expect(addItem).toHaveBeenCalledTimes(1))
    expect(cartItems.find((i) => i.product.id === 101)!.quantity).toBe(8)
  })

  it('requires variant confirmation before adding; no variant is silently selected', async () => {
    const cereal = variantProduct()
    renderSpecials([special({ products: [cereal] })])
    await screen.findByText('Weekend Deal')

    fireEvent.click(screen.getByRole('button', { name: /Add sale items to cart/ }))

    // The variant-selection modal opens and nothing has been added yet.
    expect(await screen.findByText('Choose options')).toBeInTheDocument()
    expect(screen.getByText(/Pick one option for each item before adding/)).toBeInTheDocument()
    expect(addItem).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Add to cart/ })).toBeDisabled()

    // Choose the 500g variant, then confirm.
    fireEvent.click(screen.getByRole('button', { name: /500g/ }))
    fireEvent.click(screen.getByRole('button', { name: /Add to cart/ }))

    await waitFor(() => expect(addItem).toHaveBeenCalledTimes(1))

    // The cart line carries the variant's id (301), not the base product id (201).
    expect(addItem).toHaveBeenCalledWith(expect.objectContaining({ id: 301 }))
    expect(cartItems.find((i) => i.product.id === 301)).toBeTruthy()
  })

  it('uses the selected variant price instead of the parent price', async () => {
    const cereal = variantProduct({ effective_price: 25 })
    renderSpecials([special({ products: [cereal] })])
    await screen.findByText('Weekend Deal')
    fireEvent.click(screen.getByRole('button', { name: /Add sale items to cart/ }))
    fireEvent.click(await screen.findByRole('button', { name: /1kg/ }))
    fireEvent.click(screen.getByRole('button', { name: /Add to cart/ }))
    await waitFor(() => expect(cartItems[0]?.product).toMatchObject({ id: 302, price: 60, sale_price: 60, effective_price: null }))
  })

  it('adds eligible items and names the skipped item when one is out of stock', async () => {
    const cola = product({ id: 101, name: 'Cola' })
    const ghost = outOfStockProduct({ id: 102, name: 'Ghost Cola' })
    renderSpecials([special({ products: [cola, ghost] })])
    await screen.findByText('Weekend Deal')

    fireEvent.click(screen.getByRole('button', { name: /Add sale items to cart/ }))

    await waitFor(() => expect(addItem).toHaveBeenCalledTimes(1))
    expect(addItem).toHaveBeenCalledWith(cola)
    expect(addItem).not.toHaveBeenCalledWith(ghost)
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining('Ghost Cola'),
      expect.any(Object),
    )
  })

  it('does not add a duplicate batch when clicked repeatedly while processing', async () => {
    const cola = product({ id: 101, name: 'Cola' })
    const honey = product({ id: 102, name: 'Wild Honey' })
    renderSpecials([special({ products: [cola, honey] })])
    await screen.findByText('Weekend Deal')

    const button = screen.getByRole('button', { name: /Add sale items to cart/ })
    fireEvent.click(button)
    fireEvent.click(button) // rapid repeat in the same tick

    await waitFor(() => expect(addItem).toHaveBeenCalledTimes(2))
    expect(addItem).toHaveBeenCalledWith(cola)
    expect(addItem).toHaveBeenCalledWith(honey)
  })

  it('does not show a bulk-add action for an empty offer', async () => {
    renderSpecials([special({ products: [] })])
    await screen.findByText('Weekend Deal')

    expect(
      screen.queryByRole('button', { name: /Add sale items to cart/ }),
    ).not.toBeInTheDocument()
  })

  it('does not add anything for an offer whose items are all unavailable and reports them', async () => {
    const ghost = outOfStockProduct({ id: 102, name: 'Ghost Cola' })
    const alsoGone = outOfStockProduct({ id: 103, name: 'Also Gone' })
    renderSpecials([special({ products: [ghost, alsoGone] })])
    await screen.findByText('Weekend Deal')

    fireEvent.click(screen.getByRole('button', { name: /Add sale items to cart/ }))

    expect(addItem).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining('Ghost Cola'),
      expect.any(Object),
    )
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining('Also Gone'),
      expect.any(Object),
    )
  })
})
