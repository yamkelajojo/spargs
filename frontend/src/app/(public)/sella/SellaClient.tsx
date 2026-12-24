'use client'

import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { RefreshCw, Store } from '@/components/icons'
import ProductCard from '@/components/ProductCard'
import { useAllProducts, useCategories } from '@/lib/query'
import { ease } from '@/lib/motion/tokens'

const GRID = 'grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4'

/**
 * Spargs Sella - the liquor department.
 *
 * Products are ordinary catalogue rows scoped by `department=sella`; every
 * pack format (single, 6-pack, 24-pack carton) is its own SKU grouped by
 * `variant_group`, so the shared cart and checkout work unchanged. All Sella
 * lines are age-restricted and checkout asks for the 18+ confirmation.
 */
export default function SellaClient() {
  const shouldReduce = useReducedMotion()
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  const { data: products = [], isLoading, error, refetch } = useAllProducts({ department: 'sella' })
  const { data: allCategories = [] } = useCategories()

  const categories = useMemo(
    () => allCategories.filter(category => category.slug.startsWith('sella-')),
    [allCategories],
  )

  // One card per brand; the product page owns the pack-size picker.
  const visible = useMemo(() => {
    const scoped = activeCategory ? products.filter(p => p.category?.slug === activeCategory) : products
    const seen = new Set<string>()
    return scoped.filter(product => {
      const key = product.variant_group ?? `product-${product.id}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
  }, [products, activeCategory])

  const selectedCategory = categories.find(category => category.slug === activeCategory)

  return (
    <div>
      <section className="bg-gradient-to-br from-powder via-white to-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16">
          <motion.div
            initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: ease.apple }}
          >
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-foreground">
              <Store size={15} aria-hidden="true" /> Spargs Sella
            </p>
            <h1 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight text-midnight sm:text-4xl">
              Beer, wine, spirits and more
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              South Africa&apos;s favourite brands in singles, six-packs and cartons.
              Strictly 18+: your ID may be checked on delivery.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-xl font-bold uppercase tracking-tight sm:text-2xl">
            {selectedCategory?.name ?? 'All Sella'}
            {!isLoading && !error && (
              <span className="ml-3 align-middle text-sm font-normal normal-case tracking-normal text-gray-400">
                {visible.length} {visible.length === 1 ? 'brand' : 'brands'}
              </span>
            )}
          </h2>

          <div role="tablist" aria-label="Filter Sella by category" className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
            <button
              role="tab"
              aria-selected={activeCategory === null}
              onClick={() => setActiveCategory(null)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-light transition-colors ${activeCategory === null ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              All
            </button>
            {categories.map(category => (
              <button
                key={category.id}
                role="tab"
                aria-selected={activeCategory === category.slug}
                onClick={() => setActiveCategory(category.slug)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-light transition-colors ${activeCategory === category.slug ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {category.name.replace(/^Sella\s+/, '')}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <div role="alert" className="flex flex-col items-center rounded-card border border-border bg-white px-5 py-10 text-center shadow-sm">
            <p className="text-lg font-semibold text-foreground">We couldn&apos;t load the Sella range</p>
            <p className="mt-1 text-sm text-slate-600">The liquor shelf will be back as soon as the connection is.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-4 inline-flex items-center gap-2 rounded-button bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
            >
              <RefreshCw size={15} aria-hidden="true" /> Try again
            </button>
          </div>
        ) : isLoading ? (
          <div className={GRID} aria-hidden="true">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse rounded-xl bg-gray-50" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            <Store size={40} className="mx-auto mb-3 opacity-50" />
            <p className="text-lg">Nothing on this shelf yet</p>
            <p className="mt-1 text-sm">
              {activeCategory ? 'Try another category.' : 'New Sella stock is added as it arrives in store.'}
            </p>
          </div>
        ) : (
          <div className={GRID}>
            {visible.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-col items-start gap-3 rounded-card border border-border bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-powder text-primary">
              <Store size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold text-foreground">Spargs Sella at Kokstad</p>
              <p className="mt-0.5 text-sm text-slate-600">
                Strictly 18+. Checkout asks you to confirm your age when an order contains Sella items.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
