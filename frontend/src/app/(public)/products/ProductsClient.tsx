'use client'



import { useState, useRef, useEffect } from 'react'

import { useSearchParams } from 'next/navigation'

import { motion, AnimatePresence, useReducedMotion } from 'motion/react'

import { Search, SlidersHorizontal, ShoppingCart, RefreshCw } from '@/components/icons'

import ProductCard from '@/components/ProductCard'

import CategoryGrid from '@/components/CategoryGrid'

import type { Product } from '@/types'

import { useAllProducts, useCategories } from '@/lib/query'

import { spargsAisles } from '@/lib/category-images'

import { api } from '@/lib/api'



export const FILTER_GROUPS = [

  { label: 'All', slugs: null as string[] | null },

  { label: 'Fruits & Vegetables', slugs: ['fruits-vegetables'] as string[] },

  { label: 'Meat & Poultry', slugs: ['meat-poultry'] as string[] },

  { label: 'Bakery', slugs: ['bakery'] as string[] },

  { label: 'Dairy & Eggs', slugs: ['dairy-eggs'] as string[] },

  { label: 'Beverages', slugs: ['beverages'] as string[] },

  { label: 'Snacks & Treats', slugs: ['snacks-treats'] as string[] },

  { label: 'Pantry Staples', slugs: ['pantry-staples'] as string[] },

  { label: 'Frozen Foods', slugs: ['frozen-foods'] as string[] },

  { label: 'Household', slugs: ['household'] as string[] },

  { label: 'Baby & Toddler', slugs: ['baby-toddler'] as string[] },

  { label: 'Health & Beauty', slugs: ['health-beauty'] as string[] },

  { label: 'Pet Supplies', slugs: ['pet-supplies'] as string[] },

  { label: 'Ready Meals & Deli', slugs: ['ready-meals-deli'] as string[] },

  { label: 'Stationery & School', slugs: ['stationery-school'] as string[] },

] as const



/**

 * STLC helper: find slugs in FILTER_GROUPS that are NOT in the live

 * category list. Used at runtime (dev warning) and in tests (traceability

 * to CategorySeeder). Pure — no hooks.

 */

export function findUnknownFilterSlugs(

  groups: typeof FILTER_GROUPS,

  knownSlugs: string[],

): string[] {

  const all = groups.flatMap(g => g.slugs ?? [])

  return all.filter(s => !knownSlugs.includes(s))

}



export default function ProductsClient() {

  const searchParams = useSearchParams()

  const initialSearch = searchParams.get('search') ?? ''

  const initialCategory = searchParams.get('category')

  const initialGroup = FILTER_GROUPS.find(group => group.slugs?.includes(initialCategory ?? ''))

  const [activeGroup, setActiveGroup] = useState<string>(initialGroup?.label ?? 'All')

  const [activeCategorySlug, setActiveCategorySlug] = useState<string | null>(

    initialCategory && !initialGroup ? initialCategory : null,

  )

  const [searchQuery, setSearchQuery] = useState(initialSearch)

  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch)

  const scrollRef = useRef<HTMLDivElement>(null)

  const [canScrollLeft, setCanScrollLeft] = useState(false)

  const [canScrollRight, setCanScrollRight] = useState(false)

  const shouldReduceMotion = useReducedMotion()



  // Depend on the category value, not the URLSearchParams object: navigation

  // mocks (and Next.js) can hand back a fresh object each render, which would

  // reset a user's group selection immediately after they click it.

  useEffect(() => {

    const group = FILTER_GROUPS.find(item => item.slugs?.includes(initialCategory ?? ''))

    setActiveGroup(group?.label ?? 'All')

    setActiveCategorySlug(initialCategory && !group ? initialCategory : null)

  }, [initialCategory])



  useEffect(() => {

    const timer = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 350)

    return () => clearTimeout(timer)

  }, [searchQuery])



  // Category groups filter server-side (single request per group) instead of

  // downloading the entire catalogue and filtering in memory.

  const queryParams: Record<string, string> = {}

  if (debouncedSearch) queryParams.search = debouncedSearch

  const activeSlugs = FILTER_GROUPS.find(g => g.label === activeGroup)?.slugs

  if (activeCategorySlug) queryParams.categories = activeCategorySlug

  else if (activeSlugs) queryParams.categories = (activeSlugs as readonly string[]).join(',')

  const { data: fetchedProducts = [], isLoading: productsLoading, error: productsError, refetch: refetchProducts } = useAllProducts(queryParams)

  const aisleSlugs = new Set(spargsAisles.map(category => category.slug))

  const products = fetchedProducts.filter(product =>

    (!product.category || aisleSlugs.has(product.category.slug)) &&

    !product.tags?.includes('members-only'),

  )



  // Report each settled search once (query + how many products it found).

  // Zero-result terms are the catalogue-gap signal on the analytics page.

  const lastTrackedSearch = useRef('')

  useEffect(() => {

    if (!debouncedSearch || productsLoading || productsError) return

    const key = `${debouncedSearch}:${products.length}`

    if (lastTrackedSearch.current === key) return

    lastTrackedSearch.current = key

    void api.trackSearch({ query: debouncedSearch, results_count: products.length }).catch(() => {})

  }, [debouncedSearch, productsLoading, productsError, products.length])



  // Live validation: if admin creates a category (e.g. pet-supplies → home-garden)

  // the static FILTER_GROUPS would still send the old slug and "Home" would look

  // empty. Warn in dev so the drift is caught before a shopper sees it.

  const { data: fetchedCategories = [] } = useCategories()

  const liveCategories = fetchedCategories.filter(category => aisleSlugs.has(category.slug))

  const categories = liveCategories.length ? liveCategories : spargsAisles

  useEffect(() => {

    if (!categories.length) return

    const known = (categories as { slug: string }[]).map(c => c.slug)

    const unknown = findUnknownFilterSlugs(FILTER_GROUPS, known)

    if (unknown.length && process.env.NODE_ENV !== 'production') {

      console.warn(`[ProductsClient] FILTER_GROUPS references unknown category slugs: ${unknown.join(', ')}`)

    }

  }, [categories])



  const loading = productsLoading

  const fetchError = productsError ? "Couldn't load products" : null



  useEffect(() => {

    const el = scrollRef.current

    if (!el) return

    const update = () => {

      const left = el.scrollLeft > 2

      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2

      setCanScrollLeft(left)

      setCanScrollRight(right)

    }

    update()

    el.addEventListener('scroll', update, { passive: true })

    const ro = new ResizeObserver(update)

    ro.observe(el)

    window.addEventListener('resize', update)

    return () => {

      el.removeEventListener('scroll', update)

      ro.disconnect()

      window.removeEventListener('resize', update)

    }

  }, [products.length])



  // Pills and sidebar behave the same: tapping the active group goes back

  // to All.

  const selectGroup = (label: string) => {

    setActiveCategorySlug(null)

    setActiveGroup(current => (current === label && label !== 'All' ? 'All' : label))

  }



  const selectedCategory = activeCategorySlug

    ? (categories as { slug: string; name: string }[]).find(category => category.slug === activeCategorySlug)

    : undefined

  const layoutTransition = shouldReduceMotion

    ? { duration: 0 }

    : { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const }



  const grid =

    'grid grid-cols-2 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 gap-3'



  return (

    <div className="max-w-7xl mx-auto px-4 pt-4 pb-6 sm:pt-6 sm:pb-8 lg:py-8">

      <motion.div

        layout

        transition={{ layout: layoutTransition }}

        initial={{ opacity: 0, y: 20 }}

        animate={{ opacity: 1, y: 0 }}

        className="lg:grid lg:grid-cols-[230px_1fr] lg:gap-10"

      >

        {/* ── Desktop (lg+): KFC-style sticky category sidebar ──

              Big blocky menu title and a plain text category list; the

              active item goes bold with a brand-orange rule. */}

        <aside className="hidden lg:block">

          <div className="sticky top-24">

            <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight mb-1">Shop groceries</h1>

            <p className="text-gray-500 text-sm mb-8 pr-4">Shop everyday groceries, fresh food and household essentials from your local Spargs.</p>



            <nav aria-label="Browse categories">

              <ul className="space-y-0.5">

                {selectedCategory && (

                  <li>

                    <button

                      onClick={() => setActiveCategorySlug(null)}

                      aria-current="true"

                      className="relative flex w-full items-center px-3 py-2 text-[15px] font-bold text-primary transition-colors duration-300"

                    >

                      <span aria-hidden="true" className="relative mr-1.5 flex h-3 w-2.5 shrink-0 items-center"><span className="h-[2px] w-full rounded-full bg-current opacity-70" /></span>

                      {selectedCategory.name}

                    </button>

                  </li>

                )}

                {FILTER_GROUPS.map(group => {

                  const isActive = activeGroup === group.label

                  return (

                    <li key={group.label}>

                      <button

                        onClick={() => selectGroup(group.label)}

                        aria-current={isActive ? 'true' : undefined}

                        className={`relative flex w-full items-center px-3 py-2 text-[15px] transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary/40 ${

                          isActive

                            ? 'font-bold text-primary'

                            : 'font-light text-gray-500 hover:text-gray-900'

                        }`}

                      >

                        {/* Atmospheric glow — a blurred ellipse that extends

                            past the tab and fades with no hard edge. Never

                            clipped: no overflow-hidden up this tree. */}

                        {isActive && (

                          <span

                            aria-hidden="true"

                            className="pointer-events-none absolute -inset-x-3 inset-y-0 rounded-full bg-primary/10 blur-xl"

                          />

                        )}

                        {/* Minimal dash indicator — its slot is reserved on

                            every tab so labels stay aligned; the line scales

                            in only for the active item. */}

                        <span aria-hidden="true" className="relative mr-1.5 flex h-3 w-2.5 shrink-0 items-center">

                          <span

                            className={`h-[2px] w-full origin-left rounded-full bg-current transition-transform duration-300 ${

                              isActive ? 'scale-x-100 opacity-70' : 'scale-x-0 opacity-0'

                            }`}

                          />

                        </span>

                        <span className="relative">{group.label === 'All' ? 'All Products' : group.label}</span>

                      </button>

                    </li>

                  )

                })}

              </ul>

            </nav>

          </div>

        </aside>



        <motion.section layout transition={{ layout: layoutTransition }} aria-label="Products">

          {/* ── Mobile / tablet header: title, search and filter pills ── */}

          <div className="lg:hidden">

            <h1 className="font-display text-[1.75rem] leading-tight sm:text-4xl font-bold mb-1.5 sm:mb-2">Products</h1>

            <p className="text-gray-500 text-sm sm:text-base mb-4 sm:mb-6">Shop everyday groceries, fresh food and household essentials from your local Spargs.</p>



            <div className="relative max-w-md mb-4 sm:mb-6">

              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

              <input

                type="text"

                value={searchQuery}

                onChange={e => setSearchQuery(e.target.value)}

                placeholder="Search products..."

                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"

              />

            </div>



            <div className="relative mb-4 overflow-hidden">

              <div

                ref={scrollRef}

                role="tablist"

                aria-label="Filter by category"

                className="scrollbar-none flex w-full max-w-full items-center gap-2 overflow-x-auto flex-nowrap scroll-smooth snap-x snap-mandatory pb-1 pr-1"

              >

                <SlidersHorizontal size={16} className="text-gray-400 shrink-0" aria-hidden="true" />

                {selectedCategory && (

                  <button

                    role="tab"

                    aria-selected="true"

                    onClick={() => setActiveCategorySlug(null)}

                    className="shrink-0 snap-start whitespace-nowrap px-3 py-1.5 rounded-full text-sm font-light bg-primary text-white transition-colors"

                  >

                    {selectedCategory.name}

                  </button>

                )}

                {FILTER_GROUPS.map(group => {

                  const isActive = activeGroup === group.label

                  return (

                    <button

                      key={group.label}

                      role="tab"

                      aria-selected={isActive}

                      onClick={() => selectGroup(group.label)}

                      className={`shrink-0 snap-start whitespace-nowrap px-3 py-1.5 rounded-full text-sm font-light transition-colors ${

                        isActive ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'

                      }`}

                    >

                      {group.label}

                    </button>

                  )

                })}

              </div>

              <div

                aria-hidden="true"

                className={`pointer-events-none absolute left-0 top-0 h-full w-6 bg-gradient-to-r from-white to-transparent transition-opacity duration-200 sm:hidden ${canScrollLeft ? 'opacity-100' : 'opacity-0'}`}

              />

              <div

                aria-hidden="true"

                className={`pointer-events-none absolute right-0 top-0 h-full w-6 bg-gradient-to-l from-white to-transparent transition-opacity duration-200 sm:hidden ${canScrollRight ? 'opacity-100' : 'opacity-0'}`}

              />

            </div>

          </div>



          {/* ── Desktop search + KFC-style section heading ── */}

          <div className="hidden lg:block">

            <div className="relative max-w-md mb-6">

              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

              <input

                type="text"

                value={searchQuery}

                onChange={e => setSearchQuery(e.target.value)}

                placeholder="Search products..."

                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary outline-none"

              />

            </div>



            <h2 className="font-display text-2xl xl:text-3xl font-bold uppercase tracking-tight mb-5">

              {selectedCategory?.name ?? (activeGroup === 'All' ? 'All Products' : activeGroup)}

              {!loading && !fetchError && (

                <span className="ml-3 align-middle text-sm font-normal normal-case tracking-normal text-gray-400">

                  {products.length} {products.length === 1 ? 'item' : 'items'}

                </span>

              )}

            </h2>

          </div>



          {/* Results render once — the layout around them is what responds. */}

          <motion.div layout transition={{ layout: layoutTransition }}>

          <AnimatePresence initial={false} mode="popLayout">

          {fetchError ? (

            <motion.div key="error" layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-8">

              <div role="alert" className="mb-7 flex flex-col items-center rounded-card border border-border bg-white px-5 py-7 text-center shadow-sm">

                <p className="text-lg font-semibold text-foreground">{fetchError}</p>

                <p className="mt-1 text-sm text-slate-600">The aisle photos are ready while online stock is reconnecting.</p>

                <button type="button" onClick={() => void refetchProducts()} className="mt-4 inline-flex items-center gap-2 rounded-button bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-dark">

                  <RefreshCw size={15} aria-hidden="true" /> Try again

                </button>

              </div>

              <h2 className="mb-4 text-xl font-bold text-foreground">Browse the aisles</h2>

              <CategoryGrid categories={categories} />

            </motion.div>

          ) : loading ? (

            <motion.div key="loading" layout className={grid} aria-hidden="true">

              {Array.from({ length: 10 }).map((_, i) => (

                <div key={i} className="bg-gray-50 rounded-xl aspect-square animate-pulse" />

              ))}

            </motion.div>

          ) : products.length === 0 ? (

            <motion.div

              key="empty"

              layout

              initial={{ opacity: 0, scale: 0.8, filter: 'blur(8px)' }}

              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}

              transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}

              className="text-center py-16 text-gray-400"

            >

              <ShoppingCart size={40} className="mx-auto mb-3 opacity-50" />

              <p className="text-lg">{debouncedSearch || activeCategorySlug || activeGroup !== 'All' ? 'Nothing matches your search' : 'Online products are being added'}</p>

              <p className="text-sm mt-1">{debouncedSearch || activeCategorySlug || activeGroup !== 'All' ? 'Try adjusting your search or filter.' : 'Browse an aisle while the Spargs online catalogue is prepared.'}</p>

            </motion.div>

          ) : (

            <motion.div key="products" layout className={grid}>

              {products.map(product => (

                <motion.div

                  key={product.id}

                  layout

                  transition={{ layout: layoutTransition }}

                  initial={shouldReduceMotion ? false : { opacity: 0.65 }}

                  animate={{ opacity: 1 }}

                >

                  <ProductCard product={product} />

                </motion.div>

              ))}

            </motion.div>

          )}

          </AnimatePresence>

          </motion.div>

        </motion.section>

      </motion.div>

    </div>

  )

}

