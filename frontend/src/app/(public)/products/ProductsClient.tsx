'use client'



import { useState, useRef, useEffect } from 'react'

import { useSearchParams, useRouter } from 'next/navigation'

import {
  buildProductsHref,
  consumeScrollRestore,
  getSessionStorage,
  writeProductsReturn,
} from '@/lib/productsFilters'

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

  const router = useRouter()

  // Latest debounced term, read by the URL->state effect without making it a
  // dependency (which would create a state<->URL loop while typing).
  const debouncedSearchRef = useRef(debouncedSearch)
  debouncedSearchRef.current = debouncedSearch

  // Category clicks push a history entry; search typing replaces quietly.
  const historyModeRef = useRef<'replace' | 'push'>('replace')

  // The last href this client wrote to the URL, used to tell our own writes
  // apart from external Back/Forward/Header navigations.
  const lastWrittenHrefRef = useRef(
    buildProductsHref({ search: initialSearch, category: initialCategory }),
  )

  // Latest window scroll offset. It is persisted on link activation (see the
  // click-capture effect below), NOT in an unmount cleanup: React runs that
  // cleanup after the route swap, once Next has reset scroll to 0, so a
  // cleanup flush would clobber the saved offset with 0.
  const scrollYRef = useRef(0)
  const canonicalHrefRef = useRef('/products')
  const restoreScrollYRef = useRef<number | null>(null)

  // Capture a pending scroll restore before the memory-write effect can
  // overwrite the stored scrollY with the fresh mount's starting position.
  useEffect(() => {
    // StrictMode re-runs this setup in dev after the one-shot flag was already
    // consumed: never overwrite a captured offset (including 0) with the null
    // a second consume would return.
    if (restoreScrollYRef.current != null) return
    restoreScrollYRef.current = consumeScrollRestore(getSessionStorage())
  }, [])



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

  // Browser Back/Forward or a Header search while already on /products changes
  // ?search= without a remount; adopt it. Our own debounced URL writes settle
  // on the same value and are ignored via the ref, so this never fights typing.
  useEffect(() => {
    const urlSearch = initialSearch.trim()
    if (urlSearch !== debouncedSearchRef.current.trim()) {
      setSearchQuery(urlSearch)
      setDebouncedSearch(urlSearch)
    }
  }, [initialSearch])



  // Category groups filter server-side (single request per group) instead of

  // downloading the entire catalogue and filtering in memory.

  const queryParams: Record<string, string> = {}

  if (debouncedSearch) queryParams.search = debouncedSearch

  const activeSlugs = FILTER_GROUPS.find(g => g.label === activeGroup)?.slugs

  if (activeCategorySlug) queryParams.categories = activeCategorySlug

  else if (activeSlugs) queryParams.categories = (activeSlugs as readonly string[]).join(',')

  // The URL carries a single representative category slug (groups are 1:1
  // with slugs today); the API query above still sends the whole group list.
  const categoryUrlParam =
    activeCategorySlug ??
    (activeGroup !== 'All'
      ? (FILTER_GROUPS.find(group => group.label === activeGroup)?.slugs?.[0] ?? null)
      : null)

  const canonicalHref = buildProductsHref({ search: debouncedSearch, category: categoryUrlParam })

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

  // Single writer of the URL from filter state. Compares semantically so
  // param order/encoding and fresh searchParams object identities never cause
  // redundant navigation or a state<->URL loop.
  useEffect(() => {
    const mode = historyModeRef.current
    historyModeRef.current = 'replace'

    const currentSearch = initialSearch.trim()
    const currentCategory = initialCategory ? initialCategory.trim() || null : null
    const desiredSearch = debouncedSearch.trim()
    const desiredCategory = categoryUrlParam

    const currentHref = buildProductsHref({ search: currentSearch, category: currentCategory })

    if (currentSearch === desiredSearch && currentCategory === desiredCategory) {
      lastWrittenHrefRef.current = canonicalHref
      return
    }

    // The URL moved externally (Back/Forward/Header) and state has not caught
    // up yet: do not overwrite that URL with this render's stale state.
    if (lastWrittenHrefRef.current !== currentHref) return

    lastWrittenHrefRef.current = canonicalHref
    router[mode](canonicalHref, { scroll: false })
  }, [
    debouncedSearch,
    categoryUrlParam,
    canonicalHref,
    initialSearch,
    initialCategory,
    router,
  ])

  // Persist the canonical list location so the PDP back control can return to
  // exactly this filtered view.
  useEffect(() => {
    canonicalHrefRef.current = canonicalHref
    writeProductsReturn(getSessionStorage(), {
      href: canonicalHref,
      scrollY: scrollYRef.current,
    })
  }, [canonicalHref])

  // Track the latest scroll offset and persist it at the exact moment the
  // shopper activates an in-app link. An unmount cleanup cannot do this:
  // React runs passive cleanups after the route DOM has been swapped and
  // Next has already reset window scroll to 0, so a cleanup flush would
  // clobber the real offset with 0 (the PDP Back link then restores the top).
  useEffect(() => {
    const onScroll = () => {
      scrollYRef.current = window.scrollY
    }

    const persistCurrent = () => {
      scrollYRef.current = window.scrollY
      writeProductsReturn(getSessionStorage(), {
        href: canonicalHrefRef.current,
        scrollY: scrollYRef.current,
      })
    }

    // Capture-phase so the offset is durable before Next's link handler runs
    // and the route transition begins. Only plain left-clicks on internal
    // anchors count; modified clicks (new tab) must not affect this tab's
    // record. Persisting on a non-navigating anchor (e.g. the favourite
    // heart inside a card link) is harmless — it stores the correct position.
    const onLinkActivation = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as
        | HTMLAnchorElement
        | null
      if (!anchor) return
      const href = anchor.getAttribute('href') ?? ''
      if (!href.startsWith('/') || href.startsWith('//')) return
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return
      persistCurrent()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('click', onLinkActivation, true)
    // A real document unload (refresh / external navigation) still needs a
    // final flush; pagehide does not fire for client-side route changes.
    window.addEventListener('pagehide', persistCurrent)
    return () => {
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('click', onLinkActivation, true)
      window.removeEventListener('pagehide', persistCurrent)
    }
  }, [])

  // Returning via the PDP back control arms a one-shot restore; after the
  // filtered grid has loaded and laid out, restore the saved offset once.
  useEffect(() => {
    const y = restoreScrollYRef.current
    if (y == null || productsLoading) return
    const timer = setTimeout(() => {
      // One-shot for this mount: a later products.length/loading change must
      // not yank the page back to the old offset.
      restoreScrollYRef.current = null
      // globals.css sets `scroll-behavior: smooth` by default; without an
      // override the restore animates from the top (and can be interrupted).
      // Temporarily force instant for this one jump, then restore the rule.
      const root = document.documentElement
      const previousBehavior = root.style.scrollBehavior
      root.style.scrollBehavior = 'auto'
      window.scrollTo(0, y)
      root.style.scrollBehavior = previousBehavior
    }, 60)
    return () => clearTimeout(timer)
  }, [productsLoading, products.length])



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
    // Compute the next selection from the current render's state so a no-op
    // click (e.g. "All Products" while already on All) does NOT arm a push:
    // otherwise the stale 'push' would leak into the next debounced search
    // and add a spurious history entry instead of replacing.
    const nextGroup = activeGroup === label && label !== 'All' ? 'All' : label
    const willChange = nextGroup !== activeGroup || activeCategorySlug !== null
    if (willChange) historyModeRef.current = 'push'

    setActiveCategorySlug(null)

    setActiveGroup(nextGroup)
  }

  const clearCategory = () => {

    historyModeRef.current = 'push'

    setActiveCategorySlug(null)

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

                      onClick={clearCategory}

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

                    onClick={clearCategory}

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

