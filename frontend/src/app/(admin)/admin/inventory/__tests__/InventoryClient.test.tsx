import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import InventoryClient from '../InventoryClient'

/**
 * Inventory is a state, not a count: the row control says In stock / Out of
 * stock and every flip is confirmed in a modal before it hits the API.
 */

const { apiMocks, toastMocks } = vi.hoisted(() => ({
  apiMocks: { getStoreInventory: vi.fn(), updateStoreInventory: vi.fn() },
  toastMocks: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}))

vi.mock('@/lib/api', () => ({
  ApiError: class ApiError extends Error {},
  api: apiMocks,
}))
vi.mock('@/lib/query', () => ({ useStores: () => ({ data: [] }) }))
vi.mock('@/stores/auth-store', () => ({
  useAuthStore: () => ({ user: { id: 8, name: 'Manager', role: 'store_manager' }, isLoading: false }),
}))
vi.mock('sonner', () => ({ toast: toastMocks }))

const ROWS = [
  {
    id: 1, store_id: 1, product_id: 10, stock_quantity: 5, reserved_quantity: 0, is_available: true,
    product: { id: 10, name: 'Heritage Tee', slug: 'heritage-tee', unit: 'each', price: 249.99, image: null },
  },
  {
    id: 2, store_id: 1, product_id: 11, stock_quantity: 0, reserved_quantity: 3, is_available: false,
    product: { id: 11, name: 'Daily Chino', slug: 'daily-chino', unit: 'each', price: 449.99, image: null },
  },
]

function renderClient() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <InventoryClient />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  apiMocks.getStoreInventory.mockResolvedValue({ data: ROWS })
  apiMocks.updateStoreInventory.mockResolvedValue({ data: ROWS[0] })
})

describe('InventoryClient availability toggle', () => {
  it('shows In stock and Out of stock states from is_available', async () => {
    renderClient()

    expect(await screen.findByRole('button', { name: /mark heritage tee out of stock/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /mark daily chino in stock/i })).toBeInTheDocument()
  })

  it('asks for confirmation before marking a product out of stock', async () => {
    renderClient()

    fireEvent.click(await screen.findByRole('button', { name: /mark heritage tee out of stock/i }))

    expect(screen.getByText(/mark "heritage tee" out of stock\?/i)).toBeInTheDocument()
    fireEvent.click(screen.getByText(/^cancel$/i))

    expect(apiMocks.updateStoreInventory).not.toHaveBeenCalled()
  })

  it('calls updateStoreInventory with is_available false on confirm', async () => {
    renderClient()

    fireEvent.click(await screen.findByRole('button', { name: /mark heritage tee out of stock/i }))
    fireEvent.click(screen.getByText(/mark out of stock/i))

    await waitFor(() =>
      expect(apiMocks.updateStoreInventory).toHaveBeenCalledWith(10, { is_available: false }, undefined),
    )
  })

  it('calls updateStoreInventory with is_available true for an unavailable product', async () => {
    renderClient()

    fireEvent.click(await screen.findByRole('button', { name: /mark daily chino in stock/i }))
    fireEvent.click(screen.getByText(/mark in stock/i))

    await waitFor(() =>
      expect(apiMocks.updateStoreInventory).toHaveBeenCalledWith(11, { is_available: true }, undefined),
    )
  })

  it('keeps the toggle for products with reserved stock and surfaces API errors', async () => {
    apiMocks.updateStoreInventory.mockRejectedValue(new Error('nope'))
    renderClient()

    // The reserved-quantity row still offers the toggle.
    fireEvent.click(await screen.findByRole('button', { name: /mark daily chino in stock/i }))
    fireEvent.click(screen.getByText(/mark in stock/i))

    await waitFor(() => expect(toastMocks.error).toHaveBeenCalled())
  })
})
