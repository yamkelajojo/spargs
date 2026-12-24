'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ChevronLeft, Minus, Package, Plus, ShoppingCart, Store } from '@/components/icons'
import SafeImage from '@/components/SafeImage'
import { useCartStore } from '@/stores/cart-store'
import { emitCartAdded } from '@/lib/cart-events'
import { useProduct } from '@/lib/query'
import { formatZar } from '@/lib/money'

export default function NxibaProductDetailClient({ slug }: { slug: string }) {
  const { data: product, isLoading: loading, error } = useProduct(slug)
  const addItem = useCartStore(s => s.addItem)
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-medium text-red-500">Couldn&apos;t load this Nxiba item</p>
        <p className="mt-1 text-sm text-gray-500">Give it another try in a moment.</p>
        <Link href="/nxiba" className="mt-4 inline-block text-primary hover:underline">Back to Nxiba</Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl animate-pulse px-4 py-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2">
          <div className="aspect-square rounded-2xl bg-gray-50" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 rounded bg-gray-50" />
            <div className="h-4 w-1/4 rounded bg-gray-50" />
            <div className="h-10 w-1/3 rounded bg-gray-50" />
            <div className="h-20 rounded bg-gray-50" />
          </div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg text-gray-500">Nxiba item not found.</p>
        <Link href="/nxiba" className="mt-4 inline-block text-primary hover:underline">Back to Nxiba</Link>
      </div>
    )
  }

  const price = Number(product.effective_price ?? product.sale_price ?? product.price)
  const hasSale = product.effective_price != null && Number(product.effective_price) < Number(product.price)
  const variants = product.variants ?? []
  const collectionStores = (product.stores ?? []).map(store => store.name)
  const inStock = (product.stores?.length ?? 0) > 0

  const handleAdd = () => {
    addItem(product, quantity)
    emitCartAdded(product.name)
    setAdded(true)
    setQuantity(1)
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
      <Link href="/nxiba" className="mb-6 inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-primary">
        <ChevronLeft size={16} /> Back to Nxiba
      </Link>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45 }}
          className="relative flex aspect-square items-center justify-center rounded-2xl bg-gray-50 p-8"
        >
          {product.image ? (
            <SafeImage src={product.image} alt={product.name} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-contain p-8" />
          ) : (
            <Package size={64} className="text-gray-200" />
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45 }}>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-foreground">Nxiba Clothing</p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-midnight sm:text-3xl">{product.name}</h1>
          <p className="mt-1 text-sm uppercase tracking-wider text-gray-500">{product.unit}</p>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-bold text-gray-900">{formatZar(price)}</span>
            {hasSale && <span className="text-sm text-gray-500 line-through">{formatZar(Number(product.price))}</span>}
          </div>

          {product.description && (
            <p className="mt-4 text-sm leading-relaxed text-slate-600">{product.description}</p>
          )}

          {variants.length > 1 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold text-foreground">Size &amp; colour</p>
              <div className="flex flex-wrap gap-2">
                {variants.map(variant => {
                  const active = variant.slug === product.slug
                  return (
                    <Link
                      key={variant.id}
                      href={`/nxiba/${variant.slug}`}
                      aria-current={active ? 'page' : undefined}
                      className={`rounded-button border px-3 py-1.5 text-sm transition-colors ${
                        active
                          ? 'border-primary bg-primary text-white'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary'
                      } ${variant.in_stock ? '' : 'opacity-50'}`}
                    >
                      {variant.variant_label ?? variant.unit}
                      {!variant.in_stock && <span className="ml-1 text-xs">(sold out)</span>}
                    </Link>
                  )
                })}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex h-11 items-center rounded-button border border-gray-200 bg-white p-0.5 shadow-sm" role="group" aria-label="Quantity">
              <button
                type="button"
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center rounded-button text-gray-600 hover:bg-gray-100"
              >
                <Minus size={14} />
              </button>
              <span aria-live="polite" className="w-6 text-center text-sm font-semibold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(q => Math.min(8, q + 1))}
                disabled={quantity >= 8}
                aria-label="Increase quantity"
                className="flex h-9 w-9 items-center justify-center rounded-button bg-primary text-white hover:bg-primary-dark disabled:bg-gray-100 disabled:text-gray-300"
              >
                <Plus size={14} />
              </button>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleAdd}
              disabled={!inStock}
              className="inline-flex h-11 items-center gap-2 rounded-button bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
            >
              <ShoppingCart size={16} />
              {added ? 'Added!' : inStock ? 'Add to Cart' : 'Sold out'}
            </motion.button>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-card border border-border bg-white p-4 shadow-sm">
            <Store size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-semibold text-foreground">Click &amp; collect</p>
              {collectionStores.length > 0 ? (
                <p className="mt-0.5 text-slate-600">Collect at {collectionStores.join(', ')}. Choose Pickup at checkout.</p>
              ) : (
                <p className="mt-0.5 text-slate-600">Check stock at checkout. Choose Pickup and select a store.</p>
              )}
              <p className="mt-1 text-xs text-gray-500">Nxiba items are not delivered in v1.</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
