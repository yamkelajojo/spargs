import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import AdminNav from '../AdminNav'

/**
 * Admin navigation shell: the search entry point lives here (a nav row plus
 * the Ctrl/⌘+K shortcut registered by the palette itself).
 */

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin/dashboard',
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('@/stores/auth-store', () => ({
  useAuthStore: () => ({ user: { id: 1, name: 'Manager', role: 'store_manager' }, logout: vi.fn() }),
}))
vi.mock('@/lib/query', () => ({
  useAdminSearch: () => ({ data: undefined, isLoading: false, isError: false, error: null, refetch: vi.fn() }),
}))

describe('AdminNav', () => {
  it('renders a search trigger and opens the palette on click', () => {
    render(<AdminNav />)

    expect(screen.queryByLabelText('Search admin')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /search/i }))

    expect(screen.getByLabelText('Search admin')).toBeInTheDocument()
  })
})
