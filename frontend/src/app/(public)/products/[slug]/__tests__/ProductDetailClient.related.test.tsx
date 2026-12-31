import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react'

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

import React from 'react'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import type { Product } from '@/types'



/**

 * Product page related items + scroll-morphing add-to-cart:

 * - The related shelf renders under the product info.

 * - While the shelf is in view, the inline CTA morphs into a fixed

 *   bottom-right button; back at the product info it morphs back.

 */



let intersectionCallback: ((entries: Array<{ isIntersecting: boolean }>) => void) | null = null



class MockIntersectionObserver {

  constructor(cb: (entries: Array<{ isIntersecting: boolean }>) => void) {

    intersectionCallback = cb

  }

  observe = vi.fn()

  disconnect = vi.fn()

  unobserve = vi.fn()

  takeRecords = () => []

  root = null

  rootMargin = ''

  thresholds = []

}



vi.stubGlobal('IntersectionObserver', MockIntersectionObserver as unknown as typeof IntersectionObserver)



vi.mock('@/lib/api', () => ({

  ApiError: class ApiError extends Error {

    status: number

    constructor(message: string, status: number) {

      super(message)

      this.status = status

    }

  },

  api: {

    getProduct: vi.fn(),

    getRelatedProducts: vi.fn(),

  },

}))



vi.mock('@/lib/query', () => ({

  useProduct: (slug: string) => mockUseProduct(slug),

  useRelatedProducts: (slug: string) => mockUseRelated(slug),

  useSpecials: () => mockUseSpecials(),

}))



vi.mock('motion/react', async () => {

  const mock = (await import('@/test/motion-mock')).default

  return {

    ...mock,

    useSpring: (v: number) => ({ set: () => {}, on: () => () => {}, get: () => v, stop: () => {} }),

    useTransform: (mv: { get: () => number }, fn: (v: number) => string) => fn(mv.get()),

  }

})



const mockUseProduct = vi.fn()

const mockUseRelated = vi.fn()

const mockUseSpecials = vi.fn()



import ProductDetailClient from '../ProductDetailClient'



const product = (over: Partial<Product> = {}): Product => ({

  id: 1,

  category_id: 3,

  name: 'Full Cream Milk 1L',

  slug: 'full-cream-milk',

  description: 'Farm fresh full cream milk.',

  image: null,

  images: null,

  unit: '1l',

  price: 24.99,

  sale_price: null,

  tags: ['fresh'],

  is_featured: false,

  ...over,

})



function renderDetail() {

  const queryClient = new QueryClient({

    defaultOptions: { queries: { retry: false } },

  })

  return render(

    <QueryClientProvider client={queryClient}>

      <ProductDetailClient slug="full-cream-milk" />

    </QueryClientProvider>,

  )

}



beforeEach(() => {

  vi.clearAllMocks()

  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver as unknown as typeof IntersectionObserver)

  intersectionCallback = null

  mockUseProduct.mockReturnValue({ data: product(), isLoading: false, error: null })

  mockUseRelated.mockReturnValue({

    data: [

      product({ id: 2, name: 'Double Cream Yogurt 1kg', slug: 'yogurt', price: 39.99 }),

      product({ id: 3, name: 'Cheddar Block 500g', slug: 'cheddar', price: 74.99 }),

    ],

    isLoading: false,

  })

  mockUseSpecials.mockReturnValue({ data: [] })

})



afterEach(() => {

  vi.unstubAllGlobals()

})



describe('ProductDetailClient related shelf', () => {

  it('renders a loaded sale product after the loading state', () => {
    mockUseProduct.mockReturnValue({ data: undefined, isLoading: true, error: null })
    const client = new QueryClient()
    const tree = () => <QueryClientProvider client={client}><ProductDetailClient slug="full-cream-milk" /></QueryClientProvider>
    const view = render(tree())
    mockUseProduct.mockReturnValue({ data: product({ sale_price: 19.99, effective_price: 19.99 }), isLoading: false, error: null })
    expect(() => view.rerender(tree())).not.toThrow()
    expect(screen.getAllByText('R 19.99').length).toBeGreaterThan(0)
  })

  it('renders related items under the product info with links', async () => {

    renderDetail()



    expect(screen.getByRole('region', { name: /related products/i })).toBeTruthy()

    expect(await screen.findByText('Double Cream Yogurt 1kg')).toBeTruthy()

    expect(screen.getByText('Cheddar Block 500g')).toBeTruthy()

    expect(screen.getByRole('link', { name: /Double Cream Yogurt/i })).toHaveAttribute('href', '/products/yogurt')

    expect(screen.getByRole('link', { name: /Cheddar Block/i })).toHaveAttribute('href', '/products/cheddar')

  })

  it('keeps the plain Sale badge on related-products cards', async () => {

    mockUseRelated.mockReturnValue({

      data: [product({ id: 9, name: 'Discounted Yogurt', slug: 'discounted-yogurt', price: 40, effective_price: 30 })],

      isLoading: false,

    })

    renderDetail()

    const relatedSection = await screen.findByRole('region', { name: /related products/i })

    const related = within(relatedSection)

    expect(await related.findByText('Sale')).toBeInTheDocument()

    expect(related.queryByText(/%\s*off/)).toBeNull()

  })



  it('keeps the cart action on the current product', async () => {

    renderDetail()

    // The heading confirms the section is about suggestions, the price next

    // to the CTA must stay the current product's price.

    expect(screen.getAllByText('R 24.99').length).toBeGreaterThan(0)

    expect(screen.queryByText('R 39.99 /')).toBeNull()

  })

})



describe('ProductDetailClient scroll-morphing add-to-cart', () => {

  it('shows the inline CTA at the top and morphs it into a fixed bottom-right button when the inline CTA scrolls out of view', async () => {

    renderDetail()



    // At the top: inline button visible, no fixed one.

    expect(screen.getByRole('button', { name: /add to cart/i })).toBeTruthy()

    expect(screen.queryByRole('button', { name: /add full cream milk 1l to cart/i })).toBeNull()



    // Inline CTA scrolls out of view → inline disappears, fixed pill appears with price.

    await act(async () => {

      intersectionCallback?.([{ isIntersecting: false }])

    })

    await waitFor(() => {

      expect(screen.queryByRole('button', { name: /^add to cart$/i })).toBeNull()

    })

    const floating = screen.getByRole('button', { name: /add full cream milk 1l to cart/i })

    expect(floating.className).toContain('fixed')

    expect(floating.className).toContain('bottom-6')

    expect(floating.className).toContain('right-6')

    expect(floating.textContent).toContain('R 24.99')



    // Scroll back to the inline CTA → inline returns, floating disappears.

    await act(async () => {

      intersectionCallback?.([{ isIntersecting: true }])

    })

    await waitFor(() => {

      expect(screen.getByRole('button', { name: /^add to cart$/i })).toBeTruthy()

    })

    expect(screen.queryByRole('button', { name: /add full cream milk 1l to cart/i })).toBeNull()

  })

})


describe('ProductDetailClient "More in this sale" offer sections', () => {

  const inWindow = () => {
    const now = new Date()
    return {
      start: new Date(now.getTime() - 2 * 86400000).toISOString(),
      end: new Date(now.getTime() + 1 * 86400000).toISOString(),
    }
  }

  const pastWindow = () => {
    const now = new Date()
    return {
      start: new Date(now.getTime() - 20 * 86400000).toISOString(),
      end: new Date(now.getTime() - 10 * 86400000).toISOString(),
    }
  }

  const futureWindow = () => {
    const now = new Date()
    return {
      start: new Date(now.getTime() + 10 * 86400000).toISOString(),
      end: new Date(now.getTime() + 20 * 86400000).toISOString(),
    }
  }

  const onSale = (over: Partial<Product> = {}): Product => product({

    stores: [{ id: 1, name: 'Store', slug: 'store', is_available: true }],

    ...over,

  })

  const offSale = (over: Partial<Product> = {}): Product => product({

    stores: [],

    ...over,

  })

  it('renders a named section per active offer containing the product', async () => {

    const { start, end } = inWindow()

    mockUseSpecials.mockReturnValue({

      data: [

        {

          id: 10,

          title: 'Dairy Deal',

          slug: 'dairy-deal',

          is_active: true,

          start_date: start,

          end_date: end,

          products: [

            product(),

            onSale({ id: 2, name: 'Butter', slug: 'butter' }),

            onSale({ id: 3, name: 'Cheese', slug: 'cheese' }),

          ],

        },

        {

          id: 11,

          title: 'Breakfast Deal',

          slug: 'breakfast-deal',

          is_active: true,

          start_date: start,

          end_date: end,

          products: [product(), onSale({ id: 4, name: 'Eggs', slug: 'eggs' })],

        },

      ],

    })

    renderDetail()

    expect(screen.getByText('More in Dairy Deal')).toBeInTheDocument()

    expect(screen.getByText('More in Breakfast Deal')).toBeInTheDocument()

    expect(screen.getByText('Butter')).toBeInTheDocument()

    expect(screen.getByText('Cheese')).toBeInTheDocument()

    expect(screen.getByText('Eggs')).toBeInTheDocument()

    const links = screen.getAllByRole('link', { name: /View full sale/ })

    expect(links.map((l) => l.getAttribute('href'))).toEqual([

      '/specials/dairy-deal',

      '/specials/breakfast-deal',

    ])

  })

  it('excludes the current product, unavailable products, and inactive or out-of-window offers', async () => {

    const { start: s, end: e } = inWindow()

    const { start: ps, end: pe } = pastWindow()

    const { start: fs, end: fe } = futureWindow()

    mockUseSpecials.mockReturnValue({

      data: [

        {

          id: 10,

          title: 'Active',

          slug: 'active',

          is_active: true,

          start_date: s,

          end_date: e,

          products: [

            product(),

            onSale({ id: 2, name: 'On Shelf', slug: 'on-shelf' }),

            offSale({ id: 3, name: 'Unavailable', slug: 'unavailable' }),

          ],

        },

        {

          id: 11,

          title: 'Inactive',

          slug: 'inactive',

          is_active: false,

          start_date: s,

          end_date: e,

          products: [product(), onSale({ id: 5, name: 'Inactive Offer Item', slug: 'inactive-item' })],

        },

        {

          id: 12,

          title: 'Out of Window',

          slug: 'oow',

          is_active: true,

          start_date: fs,

          end_date: fe,

          products: [product(), onSale({ id: 6, name: 'Future Item', slug: 'future-item' })],

        },

      ],

    })

    renderDetail()

    expect(screen.getByText('More in Active')).toBeInTheDocument()

    expect(screen.getByText('On Shelf')).toBeInTheDocument()

    expect(screen.queryByText('Unavailable')).not.toBeInTheDocument()

    expect(screen.queryByText('More in Inactive')).not.toBeInTheDocument()

    expect(screen.queryByText('More in Out of Window')).not.toBeInTheDocument()

    expect(screen.queryByText('Inactive Offer Item')).not.toBeInTheDocument()

    expect(screen.queryByText('Future Item')).not.toBeInTheDocument()

  })

  it('links each card to its product and the section to the correct offer', async () => {

    const { start, end } = inWindow()

    mockUseSpecials.mockReturnValue({

      data: [{

        id: 10,

        title: 'Dairy Deal',

        slug: 'dairy-deal',

        is_active: true,

        start_date: start,

        end_date: end,

        products: [product(), onSale({ id: 2, name: 'Butter', slug: 'butter' })],

      }],

    })

    renderDetail()

    expect(screen.getByRole('link', { name: /Butter/ })).toHaveAttribute('href', '/products/butter')

    expect(screen.getByRole('link', { name: /View full sale/ })).toHaveAttribute('href', '/specials/dairy-deal')

  })

  it('keeps the related-products section present alongside the offer sections', async () => {

    const { start, end } = inWindow()

    mockUseSpecials.mockReturnValue({

      data: [{

        id: 10,

        title: 'Dairy Deal',

        slug: 'dairy-deal',

        is_active: true,

        start_date: start,

        end_date: end,

        products: [product(), onSale({ id: 2, name: 'Butter', slug: 'butter' })],

      }],

    })

    renderDetail()

    expect(screen.getByRole('region', { name: /related products/i })).toBeInTheDocument()

    expect(await screen.findByText('Double Cream Yogurt 1kg')).toBeInTheDocument()

    expect(screen.getByText('More in Dairy Deal')).toBeInTheDocument()

  })

  it('renders the More in this sale section above the related-products section', async () => {

    const { start, end } = inWindow()

    mockUseSpecials.mockReturnValue({

      data: [{

        id: 10,

        title: 'Dairy Deal',

        slug: 'dairy-deal',

        is_active: true,

        start_date: start,

        end_date: end,

        products: [product(), onSale({ id: 2, name: 'Butter', slug: 'butter' })],

      }],

    })

    renderDetail()

    const saleSection = await screen.findByRole('region', { name: /more in this sale/i })

    const relatedSection = screen.getByRole('region', { name: /related products/i })

    // DOCUMENT_POSITION_FOLLOWING (4): the related section must come after the sale section.
    expect(saleSection.compareDocumentPosition(relatedSection) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

  })

  it('renders the discount percentage on sale-product badges instead of the word Sale', async () => {

    const { start, end } = inWindow()

    mockUseSpecials.mockReturnValue({

      data: [{

        id: 10,

        title: 'Dairy Deal',

        slug: 'dairy-deal',

        is_active: true,

        start_date: start,

        end_date: end,

        products: [

          product(),

          onSale({ id: 2, name: 'Butter', slug: 'butter', price: 16.99, effective_price: 12.74 }),

          onSale({ id: 3, name: 'Cheese', slug: 'cheese', price: 100, effective_price: 90 }),

        ],

      }],

    })

    renderDetail()

    const saleSection = await screen.findByRole('region', { name: /more in this sale/i })

    const sale = within(saleSection)

    expect(sale.getByText('25% off')).toBeInTheDocument()

    expect(sale.getByText('10% off')).toBeInTheDocument()

    expect(sale.queryAllByText('Sale')).toHaveLength(0)

  })

})

describe('ProductDetailClient sale price label', () => {

  it('shows only the discount percentage, not the sale name or dash', () => {

    mockUseProduct.mockReturnValue({

      data: product({

        price: 16.99,

        final_price: 12.74,

        effective_price: 12.74,

        discount_percent: 25,

        winning_source: 'special',

        sale_name: 'Dzowdzow',

      }),

      isLoading: false,

      error: null,

    })

    renderDetail()

    expect(screen.getByText('25% off')).toBeInTheDocument()

    expect(screen.queryByText(/Dzowdzow/)).toBeNull()

    expect(screen.queryByText('Dzowdzow — 25% off')).toBeNull()

  })

})

