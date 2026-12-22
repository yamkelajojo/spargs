import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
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

const searchMock = vi.mocked(useAdminSearch)

const RESULTS: AdminSearchResults = {
  query: 'navy',
  orders: {
    total: 1,
    items: [{ id: 1, order_number: 'ORD-AAA-1001', status: 'delivered', total: 50, customer_name: 'Nandi Mokoena', created_at: '2026-12-01T10:00:00Z' }],
  },
  products: {
    total: 1,
    items: [{ id: 2, name: 'Heritage Tee', slug: 'heritage-tee', image: null, price: 249.99, category: 'Nxiba Tops', unit: 'Navy / S', variants_count: 5, is_available: true, orders: [] }],
  },
  riders: { total: 0, items: [] },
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
})
