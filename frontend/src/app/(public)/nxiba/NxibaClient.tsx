'use client'



import { useMemo, useState } from 'react'

import Link from 'next/link'

import { motion, useReducedMotion } from 'motion/react'

import { RefreshCw, Shirt, Store } from '@/components/icons'

import ProductCard from '@/components/ProductCard'

import { useAllProducts, useCategories } from '@/lib/query'

import { ease } from '@/lib/motion/tokens'

import { groupNxibaStyles } from '@/lib/nxiba'



const GRID = 'grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4'



/**

 * Nxiba catalogue. Products are ordinary catalogue rows scoped by

 * `department=nxiba`; each size/colour is its own SKU grouped by

 * `variant_group`, so the shared cart and checkout work unchanged.

 */

export default function NxibaClient() {

  const shouldReduce = useReducedMotion()

  const [activeCategory, setActiveCategory] = useState<string | null>(null)



  const { data: products = [], isLoading, error, refetch } = useAllProducts({ department: 'nxiba' })

  const { data: allCategories = [] } = useCategories()



  const categories = useMemo(

    () => allCategories.filter(category => category.slug.startsWith('nxiba-')),

    [allCategories],

  )



  // Every size/colour is its own SKU. The Nxiba display service collapses

  // them into one style per garment: clean title, sizes in the grey line.

  const visible = useMemo(() => {

    const scoped = activeCategory ? products.filter(p => p.category?.slug === activeCategory) : products

    return groupNxibaStyles(scoped)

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

              <Shirt size={15} aria-hidden="true" /> Nxiba Clothing

            </p>

            <h1 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight text-midnight sm:text-4xl">

              Everyday clothing from the Spargs family

            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">

              Tops, bottoms, footwear and accessories in the sizes and colours we carry in store.

              Have it delivered to your door or collected at the clothing counter.

            </p>

          </motion.div>

        </div>

      </section>



      <section className="mx-auto max-w-7xl px-4 py-8 sm:py-10">

        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

          <h2 className="font-display text-xl font-bold uppercase tracking-tight sm:text-2xl">

            {selectedCategory?.name ?? 'All Nxiba'}

            {!isLoading && !error && (

              <span className="ml-3 align-middle text-sm font-normal normal-case tracking-normal text-gray-400">

                {visible.length} {visible.length === 1 ? 'style' : 'styles'}

              </span>

            )}

          </h2>



          <div role="tablist" aria-label="Filter Nxiba by category" className="scrollbar-none flex gap-2 overflow-x-auto pb-1">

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

                {category.name.replace(/^Nxiba\s+/, '')}

              </button>

            ))}

          </div>

        </div>



        {error ? (

          <div role="alert" className="flex flex-col items-center rounded-card border border-border bg-white px-5 py-10 text-center shadow-sm">

            <p className="text-lg font-semibold text-foreground">We couldn&apos;t load the Nxiba range</p>

            <p className="mt-1 text-sm text-slate-600">The clothing rail will be back as soon as the connection is.</p>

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

            <Shirt size={40} className="mx-auto mb-3 opacity-50" />

            <p className="text-lg">Nothing on this rail yet</p>

            <p className="mt-1 text-sm">

              {activeCategory ? 'Try another category.' : 'New Nxiba pieces are added as they arrive in store.'}

            </p>

          </div>

        ) : (

          <div className={GRID}>

            {visible.map((style, index) => (

              <ProductCard

                key={style.id}

                product={style.product}

                displayName={style.name}

                displayUnit={style.sizeLine}

                chooseSize={style.sizes.length > 1}

                index={index}

                hrefBase="/nxiba"

              />

            ))}

          </div>

        )}



        <div className="mt-10 flex flex-col items-start gap-3 rounded-card border border-border bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-start gap-3">

            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-powder text-primary">

              <Store size={18} aria-hidden="true" />

            </span>

            <div>

              <p className="font-semibold text-foreground">Delivery or collection from Spargs Kokstad</p>

              <p className="mt-0.5 text-sm text-slate-600">

                Choose <strong>Delivery</strong> or <strong>Pickup</strong> at checkout — both are available on Nxiba items.

              </p>

            </div>

          </div>

          <Link href="/stores/kokstad" className="text-sm font-semibold text-primary hover:underline">

            Store details

          </Link>

        </div>

      </section>

    </div>

  )

}

