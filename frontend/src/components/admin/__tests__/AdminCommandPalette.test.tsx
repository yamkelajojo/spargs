import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import AdminCommandPalette from '../AdminCommandPalette'
import { useAdminSearch } from '@/lib/query'
import type { AdminSearchResults } from '@/types'

/**
 * Admin command palette: the anime.js-style search modal. One debounced query
 * feeds every group; tabs narrow to one entity; a late response for an older
 * query must never be shown under a newer one.
 *
 * jsdom does not implement the native modal dialog's open state, so role
 * queries into the dialog pass `hidden: true`; text and label queries need no
 * such workaround.
 */

vi.mock('@/lib/query', () => ({ useAdminSearch: vi.fn() }))

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: pushMock }) }))
vi.mock('@/stores/auth-store', () => ({ useAuthStore: () => ({ user: { id: 1, role: 'store_manager' } }) }))

const searchMock = vi.mocked(useAdminSearch)

const RESULTS: AdminSearchResults = {
  query: 'navy',
  orders: {
    total: 1,
    items: [{ id: 1, order_number: 'ORD-AAA-1001', status: 'delivered', total: 50, customer_name: 'Nandi Mokoena', created_at: '2026-12-01T10:00:00Z' }],
  },
  products: {
    total: 1,
    items: [{ id: 2, name: 'Heritage Tee', slug: 'heritage-tee', image: null, price: 249.99, category: 'Nxiba Tops', unit: 'Navy / S', variants_count: 5, is_available: true, orders: [{ id: 9, order_number: 'ORD-P-9', status: 'delivered', created_at: '2026-12-02T10:00:00Z' }] }],
  },
  riders: {
    total: 1,
    items: [{ id: 4, name: 'Sipho Rider', email: 'sipho@spargs.co.za', store: 'Durban Central', is_suspended: false, is_approved: true }],
  },
  people: { total: 0, items: [] },
  specials: { total: 0, items: [] },
  stores: { total: 0, items: [] },
}

const idle = { isLoading: false, isError: false, error: null, refetch: vi.fn() }

function mockSearch(overrides: Partial<ReturnType<typeof useAdminSearch>> = {}) {
  searchMock.mockReturnValue({ data: undefined, ...idle, ...overrides } as ReturnType<typeof useAdminSearch>)
}

function renderPalette(props: { open?: boolean; onOpenChange?: (open: boolean) => void } = {}) {
  const onOpenChange = props.onOpenChange ?? vi.fn()
  render(<AdminCommandPalette open={props.open ?? true} onOpenChange={onOpenChange} />)
  return { onOpenChange }
}

function typeQuery(value: string) {
  fireEvent.change(screen.getByLabelText('Search admin'), { target: { value } })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('AdminCommandPalette', () => {
  it('renders grouped results for the active tab', async () => {
    mockSearch({ data: RESULTS })
    renderPalette()
    typeQuery('navy')

    await waitFor(() => expect(screen.getByText('ORD-AAA-1001')).toBeInTheDocument())
    expect(screen.getByText('Heritage Tee')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /orders/i, hidden: true })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /products/i, hidden: true })).toBeInTheDocument()
  })

  it('filters to one group when a tab is chosen', async () => {
    mockSearch({ data: RESULTS })
    renderPalette()
    typeQuery('navy')

    await waitFor(() => expect(screen.getByText('ORD-AAA-1001')).toBeInTheDocument())
    fireEvent.click(screen.getByRole('tab', { name: /products/i, hidden: true }))

    expect(screen.queryByText('ORD-AAA-1001')).not.toBeInTheDocument()
    expect(screen.getByText('Heritage Tee')).toBeInTheDocument()
  })

  it('shows an error state with a retry button', async () => {
    const refetch = vi.fn()
    mockSearch({ isError: true, error: new Error('boom'), refetch })
    renderPalette()
    typeQuery('navy')

    await waitFor(() => expect(screen.getByText(/search is unavailable right now/i)).toBeInTheDocument())
    fireEvent.click(screen.getByText(/try again/i))
    expect(refetch).toHaveBeenCalled()
  })

  it('does not query for a single character', () => {
    mockSearch()
    vi.useFakeTimers()
    renderPalette()

    typeQuery('a')
    act(() => {
      vi.advanceTimersByTime(250)
    })

    expect(searchMock).toHaveBeenLastCalledWith('')
    expect(screen.getByText(/type at least 2 characters/i)).toBeInTheDocument()
    vi.useRealTimers()
  })

  it('debounces typing and never shows an older query under a newer one', () => {
    mockSearch()
    vi.useFakeTimers()
    renderPalette()

    typeQuery('na')
    typeQuery('navy')
    act(() => {
      vi.advanceTimersByTime(250)
    })

    expect(searchMock).toHaveBeenLastCalledWith('navy')
    expect(searchMock.mock.calls.flat()).not.toContain('na')
    vi.useRealTimers()
  })

  it('opens on Ctrl+K', () => {
    mockSearch()
    const { onOpenChange } = renderPalette({ open: false })

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })

    expect(onOpenChange).toHaveBeenCalledWith(true)
  })

  it('moves the active row with arrow keys and opens orders on Enter', async () => {
    mockSearch({ data: RESULTS })
    renderPalette()
    typeQuery('navy')
    await waitFor(() => expect(screen.getByText('ORD-AAA-1001')).toBeInTheDocument())

    const input = screen.getByLabelText('Search admin')
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(input.getAttribute('aria-activedescendant')).toContain('products-2')

    fireEvent.keyDown(input, { key: 'ArrowUp' })
    expect(input.getAttribute('aria-activedescendant')).toContain('orders-1')

    fireEvent.keyDown(input, { key: 'Enter' })
    expect(pushMock).toHaveBeenCalledWith('/admin/orders')
  })

  it('navigates to riders for a rider result', async () => {
    mockSearch({ data: RESULTS })
    renderPalette()
    typeQuery('navy')
    await waitFor(() => expect(screen.getByText('Sipho Rider')).toBeInTheDocument())

    fireEvent.click(screen.getByText('Sipho Rider'))

    expect(pushMock).toHaveBeenCalledWith('/admin/riders')
  })

  it('expands a product to list its orders', async () => {
    mockSearch({ data: RESULTS })
    renderPalette()
    typeQuery('navy')
    await waitFor(() => expect(screen.getByText('Heritage Tee')).toBeInTheDocument())

    expect(screen.queryByText('ORD-P-9')).not.toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('Show orders for Heritage Tee'))

    expect(screen.getByText('ORD-P-9')).toBeInTheDocument()
  })

  it('shows "No orders yet" for a product with no orders', async () => {
    const noOrders: AdminSearchResults = {
      ...RESULTS,
      products: { total: 1, items: [{ ...RESULTS.products.items[0], orders: [] }] },
    }
    mockSearch({ data: noOrders })
    renderPalette()
    typeQuery('navy')
    await waitFor(() => expect(screen.getByText('Heritage Tee')).toBeInTheDocument())

    fireEvent.click(screen.getByLabelText('Show orders for Heritage Tee'))

    expect(screen.getByText('No orders yet')).toBeInTheDocument()
  })

  it('opens the product quick view without navigating', async () => {
    mockSearch({ data: RESULTS })
    renderPalette()
    typeQuery('navy')
    await waitFor(() => expect(screen.getByText('Heritage Tee')).toBeInTheDocument())

    fireEvent.click(screen.getByText('Heritage Tee'))

    expect(screen.getByText('In stock')).toBeInTheDocument()
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('restores body scroll after closing the product modal and palette', async () => {
    mockSearch({ data: RESULTS })
    function Host() {
      const [open, setOpen] = useState(true)
      return <AdminCommandPalette open={open} onOpenChange={setOpen} />
    }
    render(<Host />)
    typeQuery('navy')
    await waitFor(() => expect(screen.getByText('Heritage Tee')).toBeInTheDocument())

    fireEvent.click(screen.getByText('Heritage Tee'))
    expect(screen.getByText('In stock')).toBeInTheDocument()
    expect(document.body.style.overflow).toBe('hidden')

    // jsdom cannot press Escape into a native dialog; dispatch the cancel
    // event the browser would send. The quick view is the last dialog.
    const dialogs = document.querySelectorAll('dialog')
    fireEvent(dialogs[dialogs.length - 1], new Event('cancel', { cancelable: true }))
    fireEvent.keyDown(screen.getByLabelText('Search admin'), { key: 'Escape' })

    await waitFor(() => expect(document.body.style.overflow).toBe(''))
  })

  it('closes when the Esc keycap is clicked', () => {
    mockSearch()
    const { onOpenChange } = renderPalette()

    fireEvent.click(screen.getByRole('button', { name: /close search/i, hidden: true }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('falls back to All when the selected tab disappears from the results', async () => {
    mockSearch({ data: RESULTS })
    renderPalette()
    typeQuery('navy')
    await waitFor(() => expect(screen.getByText('Heritage Tee')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('tab', { name: /products/i, hidden: true }))

    // The next query has orders but no products: the Products tab vanishes.
    mockSearch({ data: { ...RESULTS, products: { total: 0, items: [] } } })
    typeQuery('ord')

    await waitFor(() => expect(screen.getByText('ORD-AAA-1001')).toBeInTheDocument())
  })
})
