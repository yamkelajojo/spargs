import { render, screen, within, fireEvent } from '@testing-library/react'

import { describe, it, expect, vi, beforeEach } from 'vitest'

import React from 'react'



/**

 * Regression for the reported "products page crashes when I click on it".

 * The page renders the full catalogue through the client component; these

 * tests pin the loading, stocked, empty and error paths in jsdom.

 */



const mockGetAllProducts = vi.fn()

const mockGetCategories = vi.fn(() => Promise.resolve({ data: [] }))

vi.mock('@/lib/api', () => ({

  api: {

    getAllProducts: (...args: unknown[]) => mockGetAllProducts(...(args as [])),

    getCategories: (...args: unknown[]) => mockGetCategories(...(args as [])),

    trackSearch: vi.fn().mockResolvedValue(undefined),

  },

}))



const navMocks = vi.hoisted(() => {
  let params = new URLSearchParams()
  return {
    getParams: () => params,
    setParams: (next: string) => {
      params = new URLSearchParams(next)
    },
    push: vi.fn(),
    replace: vi.fn(),
  }
})

vi.mock('next/navigation', () => ({
  useSearchParams: () => navMocks.getParams(),
  useRouter: () => ({ push: navMocks.push, replace: navMocks.replace }),
}))



vi.mock('motion/react', async () => (await import('@/test/motion-mock')).default)



import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import ProductsClient from '../ProductsClient'

import { PRODUCTS_RETURN_STORAGE_KEY, PRODUCTS_SCROLL_RESTORE_KEY } from '@/lib/productsFilters'

import type { Product } from '@/types'



// jsdom has no ResizeObserver; the category-filter scroll fades use it.

class ResizeObserverStub {

  observe() {}

  unobserve() {}

  disconnect() {}

}

window.ResizeObserver = window.ResizeObserver ?? ResizeObserverStub



const renderWithClient = (ui: React.ReactNode) => {

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)

}



const product = (over: Partial<Product>): Product => ({

  id: 1,

  category_id: 1,

  name: 'Fresh Spinach',

  slug: 'fresh-spinach',

  description: null,

  image: null,

  images: null,

  unit: 'bunch',

  price: 24.99,

  sale_price: null,

  tags: null,

  is_featured: false,

  ...over,

})



beforeEach(() => {

  vi.clearAllMocks()

  navMocks.setParams('')

  window.sessionStorage.clear()

})



describe('ProductsClient (products page does not crash)', () => {

  it('renders the catalogue grid for a stocked store', async () => {

    mockGetAllProducts.mockResolvedValue([

      product({ id: 1, name: 'Fresh Spinach' }),

      product({ id: 2, name: 'Full Cream Milk', slug: 'milk' }),

    ])



    renderWithClient(<ProductsClient />)



    expect(await screen.findByText('Fresh Spinach')).toBeTruthy()

    expect(screen.getByText('Full Cream Milk')).toBeTruthy()

    expect(screen.getByRole('tablist', { name: /filter by category/i })).toBeTruthy()

  })



  it('renders the empty state, not a crash, when the database has no products', async () => {

    mockGetAllProducts.mockResolvedValue([])



    renderWithClient(<ProductsClient />)



    expect(await screen.findByText('Online products are being added')).toBeTruthy()

    expect(

      screen.getByText('Browse an aisle while the Spargs online catalogue is prepared.'),

    ).toBeTruthy()

  })



  it('renders the error state when the API fails', async () => {

    mockGetAllProducts.mockRejectedValue(new Error('backend down'))



    renderWithClient(<ProductsClient />)



    expect(await screen.findByText("Couldn't load products")).toBeTruthy()

  })



  it('keeps the page mounted with mixed dirty data (nulls everywhere)', async () => {

    mockGetAllProducts.mockResolvedValue([

      product({ id: 3, name: 'Weird Item', unit: null as unknown as string, image: null, tags: null, description: null, sale_price: null }),

    ])



    renderWithClient(<ProductsClient />)



    expect(await screen.findByText('Weird Item')).toBeTruthy()

  })



  it('desktop sidebar filters by category group and moves the active marker', async () => {

    mockGetAllProducts.mockResolvedValue([product({ id: 9, name: 'Bananas', slug: 'bananas' })])



    renderWithClient(<ProductsClient />)

    expect(await screen.findByText('Bananas')).toBeTruthy()



    const nav = screen.getByRole('navigation', { name: /browse categories/i })

    expect(within(nav).getByRole('button', { name: 'All Products' }).getAttribute('aria-current')).toBe('true')



    fireEvent.click(within(nav).getByRole('button', { name: 'Fruits & Vegetables' }))



    await vi.waitFor(() => {

      expect(mockGetAllProducts).toHaveBeenLastCalledWith(

        expect.objectContaining({ categories: 'fruits-vegetables' })

      )

    })

    // The active marker moved to Edibles and the section heading updated.

    expect(within(nav).getByRole('button', { name: 'Fruits & Vegetables' }).getAttribute('aria-current')).toBe('true')

    expect(within(nav).getByRole('button', { name: 'All Products' }).getAttribute('aria-current')).toBeNull()

    expect(screen.getByRole('heading', { level: 2, name: /fruits & vegetables/i })).toBeTruthy()

  })

})



describe('ProductsClient search/filter persistence', () => {

  function renderPage() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const utils = render(
      <QueryClientProvider client={client}>
        <ProductsClient />
      </QueryClientProvider>,
    )
    const rerenderPage = () =>
      utils.rerender(
        <QueryClientProvider client={client}>
          <ProductsClient />
        </QueryClientProvider>,
      )
    return { ...utils, rerenderPage }
  }

  const milkProducts = [
    product({ id: 1, name: 'Full Cream Milk 1L', slug: 'milk-1l' }),
    product({ id: 2, name: 'Full Cream Milk 2L', slug: 'milk-2l' }),
  ]

  it('initializes the search box and query from ?search and ?category', async () => {
    navMocks.setParams('search=milk&category=dairy-eggs')
    mockGetAllProducts.mockResolvedValue(milkProducts)

    renderPage()

    const inputs = await screen.findAllByPlaceholderText('Search products...')
    await vi.waitFor(() => expect(inputs[0]).toHaveValue('milk'))

    await vi.waitFor(() =>
      expect(mockGetAllProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'milk', categories: 'dairy-eggs' }),
      ),
    )

    expect(
      screen.getByRole('button', { name: /Dairy & Eggs/i }).getAttribute('aria-current'),
    ).toBe('true')
  })

  it('updates the URL quietly with replace while typing and records the return href', async () => {
    mockGetAllProducts.mockResolvedValue(milkProducts)
    renderPage()

    const input = (await screen.findAllByPlaceholderText('Search products...'))[0]
    fireEvent.change(input, { target: { value: 'milk' } })

    await vi.waitFor(
      () => expect(navMocks.replace).toHaveBeenCalledWith('/products?search=milk', { scroll: false }),
      { timeout: 3000 },
    )
    expect(navMocks.push).not.toHaveBeenCalled()

    await vi.waitFor(() => {
      const raw = window.sessionStorage.getItem(PRODUCTS_RETURN_STORAGE_KEY)
      expect(raw).toBeTruthy()
      expect(JSON.parse(raw as string).href).toBe('/products?search=milk')
    })
  })

  it('pushes one history entry when an aisle is selected', async () => {
    mockGetAllProducts.mockResolvedValue([product({ id: 9, name: 'Bananas', slug: 'bananas' })])
    renderPage()
    await screen.findByText('Bananas')

    const nav = screen.getByRole('navigation', { name: /browse categories/i })
    fireEvent.click(within(nav).getByRole('button', { name: 'Fruits & Vegetables' }))

    await vi.waitFor(
      () =>
        expect(navMocks.push).toHaveBeenCalledWith('/products?category=fruits-vegetables', {
          scroll: false,
        }),
      { timeout: 3000 },
    )
    expect(navMocks.replace).not.toHaveBeenCalled()
  })

  it('does not leak a push mode after a no-op click on the active All control', async () => {
    mockGetAllProducts.mockResolvedValue(milkProducts)
    renderPage()
    await screen.findByText('Full Cream Milk 1L')

    const nav = screen.getByRole('navigation', { name: /browse categories/i })
    // "All Products" is active by default; clicking it changes no state.
    fireEvent.click(within(nav).getByRole('button', { name: 'All Products' }))
    expect(navMocks.push).not.toHaveBeenCalled()

    // The next search must still replace (typing is never a push).
    const input = (await screen.findAllByPlaceholderText('Search products...'))[0]
    fireEvent.change(input, { target: { value: 'milk' } })

    await vi.waitFor(() =>
      expect(navMocks.replace).toHaveBeenCalledWith('/products?search=milk', { scroll: false }),
    )
    expect(navMocks.push).not.toHaveBeenCalled()
  })

  it('adopts search changes from browser Back/Forward without rewriting the URL', async () => {
    navMocks.setParams('search=milk')
    mockGetAllProducts.mockResolvedValue(milkProducts)
    const { rerenderPage } = renderPage()

    const input = (await screen.findAllByPlaceholderText('Search products...'))[0]
    await vi.waitFor(() => expect(input).toHaveValue('milk'))

    navMocks.replace.mockClear()
    navMocks.push.mockClear()
    navMocks.setParams('search=bread')
    rerenderPage()

    await vi.waitFor(() => expect(input).toHaveValue('bread'))
    expect(navMocks.replace).not.toHaveBeenCalled()
    expect(navMocks.push).not.toHaveBeenCalled()
  })

  it('adopts a combined search + category from Back/Forward without rewriting the URL', async () => {
    navMocks.setParams('category=dairy-eggs')
    mockGetAllProducts.mockResolvedValue(milkProducts)
    const { rerenderPage } = renderPage()

    await screen.findByText('Full Cream Milk 1L')
    await vi.waitFor(() =>
      expect(
        screen.getByRole('button', { name: /Dairy & Eggs/i }).getAttribute('aria-current'),
      ).toBe('true'),
    )

    // Simulate browser Forward to a filtered search+category entry.
    navMocks.replace.mockClear()
    navMocks.push.mockClear()
    navMocks.setParams('search=milk&category=fruits-vegetables')
    rerenderPage()

    const input = (await screen.findAllByPlaceholderText('Search products...'))[0]
    await vi.waitFor(() => expect(input).toHaveValue('milk'))
    await vi.waitFor(() =>
      expect(
        screen.getByRole('button', { name: /Fruits & Vegetables/i }).getAttribute('aria-current'),
      ).toBe('true'),
    )
    // The API receives both the term and the aisle.
    await vi.waitFor(() =>
      expect(mockGetAllProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'milk', categories: 'fruits-vegetables' }),
      ),
    )
    // Adoption must not push/replace the very URL the browser just navigated to.
    expect(navMocks.replace).not.toHaveBeenCalled()
    expect(navMocks.push).not.toHaveBeenCalled()
  })

  it('restores the saved scroll position once after the grid loads', async () => {
    navMocks.setParams('search=milk')
    window.sessionStorage.setItem(
      PRODUCTS_RETURN_STORAGE_KEY,
      JSON.stringify({ href: '/products?search=milk', scrollY: 520, savedAt: 1 }),
    )
    window.sessionStorage.setItem(PRODUCTS_SCROLL_RESTORE_KEY, '1')
    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

    mockGetAllProducts.mockResolvedValue(milkProducts)
    renderPage()

    await screen.findByText('Full Cream Milk 1L')
    await vi.waitFor(() => expect(scrollSpy).toHaveBeenCalledWith(0, 520), { timeout: 3000 })
    expect(window.sessionStorage.getItem(PRODUCTS_SCROLL_RESTORE_KEY)).toBeNull()

    scrollSpy.mockRestore()
  })

  it('keeps the saved offset when mount effects re-run (StrictMode-safe restore)', async () => {
    navMocks.setParams('search=milk')
    window.sessionStorage.setItem(
      PRODUCTS_RETURN_STORAGE_KEY,
      JSON.stringify({ href: '/products?search=milk', scrollY: 520, savedAt: 1 }),
    )
    window.sessionStorage.setItem(PRODUCTS_SCROLL_RESTORE_KEY, '1')
    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

    mockGetAllProducts.mockResolvedValue(milkProducts)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <React.StrictMode>
        <QueryClientProvider client={client}>
          <ProductsClient />
        </QueryClientProvider>
      </React.StrictMode>,
    )

    await screen.findByText('Full Cream Milk 1L')
    await vi.waitFor(() => expect(scrollSpy).toHaveBeenCalledWith(0, 520), { timeout: 3000 })

    scrollSpy.mockRestore()
  })

  it('captures scroll at product-link activation and survives the route reset + unmount', async () => {
    mockGetAllProducts.mockResolvedValue(milkProducts)
    const { unmount } = renderPage()
    await screen.findByText('Full Cream Milk 1L')

    // The shopper has scrolled deep into the catalogue.
    const scrollYSpy = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(520)
    fireEvent.scroll(window)

    // Activating a product must persist the offset synchronously, before the
    // route transition resets window scroll.
    const productLinks = screen.getAllByRole('link', { name: 'Full Cream Milk 1L' })
    fireEvent.click(productLinks[productLinks.length - 1])

    const readRecord = () =>
      JSON.parse(window.sessionStorage.getItem(PRODUCTS_RETURN_STORAGE_KEY) as string) as {
        scrollY: number
      }

    await vi.waitFor(() => expect(readRecord().scrollY).toBe(520))

    // Next swaps the route and resets scroll to 0 while the old client is
    // still mounted; those events must not overwrite the saved offset, and
    // the deferred unmount cleanup must not flush a stale 0 either.
    scrollYSpy.mockReturnValue(0)
    fireEvent.scroll(window)
    unmount()

    expect(readRecord().scrollY).toBe(520)
    scrollYSpy.mockRestore()
  })

  it('does not capture the offset for modified/new-tab link clicks', async () => {
    mockGetAllProducts.mockResolvedValue(milkProducts)
    renderPage()
    await screen.findByText('Full Cream Milk 1L')

    const scrollYSpy = vi.spyOn(window, 'scrollY', 'get').mockReturnValue(400)
    const link = screen.getAllByRole('link', { name: 'Full Cream Milk 1L' }).pop() as HTMLElement
    // Keep jsdom from attempting real navigation; the capture handler runs first.
    const preventNavigation = (event: Event) => event.preventDefault()
    link.addEventListener('click', preventNavigation)

    fireEvent.click(link, { ctrlKey: true })

    link.removeEventListener('click', preventNavigation)
    const record = JSON.parse(
      window.sessionStorage.getItem(PRODUCTS_RETURN_STORAGE_KEY) as string,
    ) as { scrollY: number }
    expect(record.scrollY).toBe(0)
    scrollYSpy.mockRestore()
  })
})

