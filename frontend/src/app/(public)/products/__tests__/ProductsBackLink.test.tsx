import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import ProductsBackLink from '../ProductsBackLink'
import {
  PRODUCTS_RETURN_STORAGE_KEY,
  PRODUCTS_SCROLL_RESTORE_KEY,
} from '@/lib/productsFilters'

beforeEach(() => {
  window.sessionStorage.clear()
})

describe('ProductsBackLink', () => {
  it('falls back to the plain products route when there is no return memory', () => {
    render(<ProductsBackLink className="back">Back to Products</ProductsBackLink>)
    const link = screen.getByRole('link', { name: /back to products/i })
    expect(link).toHaveAttribute('href', '/products')
    expect(link).toHaveClass('back')
  })

  it('uses the remembered filtered list href after mount', async () => {
    window.sessionStorage.setItem(
      PRODUCTS_RETURN_STORAGE_KEY,
      JSON.stringify({ href: '/products?search=milk&category=dairy-eggs', scrollY: 320, savedAt: 1 }),
    )
    render(<ProductsBackLink>Back to Products</ProductsBackLink>)
    const link = await screen.findByRole('link', { name: /back to products/i })
    expect(link).toHaveAttribute('href', '/products?search=milk&category=dairy-eggs')
  })

  it('ignores a corrupt or off-site stored href and stays on /products', async () => {
    window.sessionStorage.setItem(
      PRODUCTS_RETURN_STORAGE_KEY,
      JSON.stringify({ href: 'https://evil.example', scrollY: 1, savedAt: 1 }),
    )
    render(<ProductsBackLink>Back to Products</ProductsBackLink>)
    const link = await screen.findByRole('link', { name: /back to products/i })
    expect(link).toHaveAttribute('href', '/products')
  })

  it('arms the one-shot scroll restore when clicked', () => {
    render(<ProductsBackLink>Back to Products</ProductsBackLink>)
    const link = screen.getByRole('link', { name: /back to products/i })
    // Stop jsdom from attempting real anchor navigation; our onClick still runs.
    const preventNavigation = (event: MouseEvent) => event.preventDefault()
    link.addEventListener('click', preventNavigation)
    fireEvent.click(link)
    link.removeEventListener('click', preventNavigation)
    expect(window.sessionStorage.getItem(PRODUCTS_SCROLL_RESTORE_KEY)).toBe('1')
  })

  it('does not arm scroll restore for modified (new-tab) clicks', () => {
    render(<ProductsBackLink>Back to Products</ProductsBackLink>)
    const link = screen.getByRole('link', { name: /back to products/i })
    const preventNavigation = (event: MouseEvent) => event.preventDefault()
    link.addEventListener('click', preventNavigation)

    fireEvent.click(link, { ctrlKey: true })
    expect(window.sessionStorage.getItem(PRODUCTS_SCROLL_RESTORE_KEY)).toBeNull()

    fireEvent.click(link, { metaKey: true })
    expect(window.sessionStorage.getItem(PRODUCTS_SCROLL_RESTORE_KEY)).toBeNull()

    fireEvent.click(link, { shiftKey: true })
    expect(window.sessionStorage.getItem(PRODUCTS_SCROLL_RESTORE_KEY)).toBeNull()

    link.removeEventListener('click', preventNavigation)
  })

  it('renders richer children (icon + label) unchanged', () => {
    render(
      <ProductsBackLink>
        <span data-testid="chev">‹</span>
        Back to Products
      </ProductsBackLink>,
    )
    expect(screen.getByTestId('chev')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /back to products/i })).toBeInTheDocument()
  })
})
