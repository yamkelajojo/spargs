'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronLeft, Minus, Package, Plus, ShoppingCart, Store } from '@/components/icons'
import SafeImage from '@/components/SafeImage'
import { useCartStore } from '@/stores/cart-store'
import { emitCartAdded } from '@/lib/cart-events'
import { useProduct } from '@/lib/query'
import { formatZar } from '@/lib/money'
import { ease } from '@/lib/motion/tokens'
import { cn } from '@/lib/cn'
import { nxibaSize, nxibaStyleName } from '@/lib/nxiba'
import type { Product, ProductVariant } from '@/types'

/**
 * Nxiba size switching is pure client state. Every size/colour is a sibling
 * Product row that the API ships inside ONE `GET /products/{slug}` payload
 * (the `variants` array), so picking a size costs zero requests — the other
 * sizes are already on the page, their images mount stacked behind the open
 * one, and the switch is an opacity crossfade. The address bar follows along
 * via a shallow history update, so refresh/share keeps the selected size
 * without re-running the route.
 */

/**
 * Cart line for the selected size: a real SKU (own id/price/stock, which is
 * what the server syncs and charges), sharing the style's descriptive fields
 * from the payload's parent product.
 */
function toCartProduct(product: Product, variant: ProductVariant | null): Product {
  if (!variant || variant.id === product.id) return product
  return {
    ...product,
    id: variant.id,
    name: variant.name,
    slug: variant.slug,
    variant_label: variant.variant_label,
    unit: variant.unit,
    price: variant.price,
    sale_price: null,
    effective_price: variant.effective_price,
    image: variant.image,
    // Per-size store stock: the cart's nxiba pickup filter checks this per
    // line, so the parent's numbers must not masquerade as the size's.
    stores: variant.stores ?? product.stores,
  }
}

export default function NxibaProductDetailClient({ slug }: { slug: string }) {
  const { data: product, isLoading: loading, error } = useProduct(slug)
  const addItem = useCartStore(s => s.addItem)
  const shouldReduce = useReducedMotion()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)

  // Every hook above runs before the early returns below. An effect used to
  // sit after them, which changed the hook count between renders and crashed
  // the page the moment the product payload arrived.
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

  const variants = product.variants ?? []

  // Selection resolves during render — no effect needed: the size this URL
  // points at wins until the shopper picks another one.
  const currentVariant =
    variants.find(v => v.id === selectedId) ??
    variants.find(v => v.slug === slug) ??
    variants[0] ??
    null

  const price = currentVariant
    ? Number(currentVariant.effective_price ?? currentVariant.price)
    : Number(product.effective_price ?? product.sale_price ?? product.price)
  const compareAt = currentVariant ? Number(currentVariant.price) : Number(product.price)
  const hasSale = price < compareAt

  // Clean style name (no "— Grey / S"): the size lives in the grey line below.
  const displayName = nxibaStyleName(currentVariant ?? product)
  // The grey line carries the size only — "S", not "Grey / S": the colour is
  // already picked in the chips underneath.
  const displayUnit = currentVariant
    ? nxibaSize(currentVariant.variant_label ?? currentVariant.unit) || currentVariant.unit
    : product.unit

  // One <SafeImage> per distinct photo, stacked and crossfaded: the sizes
  // you have not clicked yet are already loaded and painted behind the open
  // one, so switching is instant even when each size has its own shot.
  const galleryImages = Array.from(
    new Set(
      [currentVariant?.image, product.image, ...variants.map(v => v.image)].filter(
        (src): src is string => !!src,
      ),
    ),
  )
  const activeImage =
    galleryImages.length > 0 ? (currentVariant?.image ?? product.image ?? galleryImages[0]) : null

  const collectionStores = (product.stores ?? []).map(store => store.name)
  const inStock = currentVariant ? currentVariant.in_stock : (product.stores?.length ?? 0) > 0

  const selectVariant = (variant: ProductVariant) => {
    setSelectedId(variant.id)
    // Shallow URL update: Next's history integration changes the address bar
    // without navigating, so nothing re-renders or refetches here.
    if (variant.slug !== slug && typeof window !== 'undefined') {
      try {
        window.history.replaceState(window.history.state, '', `/nxiba/${variant.slug}`)
      } catch {
        /* older browser: selection still works, the URL just stays put */
      }
    }
  }

  const handleAdd = () => {
    const cartProduct = toCartProduct(product, currentVariant)
    addItem(cartProduct, quantity)
    emitCartAdded(cartProduct.name)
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
          className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-gray-50 p-8"
        >
          {galleryImages.length > 0 ? (
            galleryImages.map(src => (
              <SafeImage
                key={src}
                src={src}
                alt={src === activeImage ? displayName : ''}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                priority={src === activeImage}
                className={cn(
                  'object-contain p-8 transition-opacity duration-300 ease-out',
                  src === activeImage ? 'opacity-100' : 'opacity-0',
                )}
              />
            ))
          ) : (
            <Package size={64} className="text-gray-200" />
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45 }}>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-foreground">Nxiba Clothing</p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-midnight sm:text-3xl">{displayName}</h1>
          <p className="mt-1 text-sm uppercase tracking-wider text-gray-500">{displayUnit}</p>

          <div className="mt-4 flex items-baseline gap-3">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={price}
                initial={{ opacity: 0, y: shouldReduce ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: shouldReduce ? 0 : -6 }}
                transition={{ duration: shouldReduce ? 0 : 0.14, ease: ease.apple }}
                className="text-2xl font-bold tabular-nums text-gray-900"
              >
                {formatZar(price)}
              </motion.span>
            </AnimatePresence>
            {hasSale && <span className="text-sm text-gray-500 line-through">{formatZar(compareAt)}</span>}
          </div>

          {product.description && (
            <p className="mt-4 text-sm leading-relaxed text-slate-600">{product.description}</p>
          )}

          {variants.length > 1 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold text-foreground">Size &amp; colour</p>
              <div className="flex flex-wrap gap-2">
                {variants.map(variant => {
                  const active = currentVariant?.id === variant.id
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => selectVariant(variant)}
                      aria-pressed={active}
                      className={cn(
                        'relative rounded-button border px-3 py-1.5 text-sm transition-colors',
                        active
                          ? shouldReduce
                            ? 'border-primary bg-primary text-white'
                            : 'border-primary text-white'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-primary hover:text-primary',
                        variant.in_stock ? '' : 'opacity-50',
                      )}
                    >
                      {active && !shouldReduce && (
                        <motion.span
                          layoutId="nxiba-size-active"
                          className="absolute inset-0 rounded-button bg-primary"
                          transition={{ duration: 0.22, ease: ease.apple }}
                        />
                      )}
                      <span className="relative">
                        {variant.variant_label ?? variant.unit}
                        {!variant.in_stock && <span className="ml-1 text-xs">(sold out)</span>}
                      </span>
                    </button>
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
              <p className="font-semibold text-foreground">Delivery or collection</p>
              {collectionStores.length > 0 ? (
                <p className="mt-0.5 text-slate-600">Collect at {collectionStores.join(', ')}, or have it delivered — choose at checkout.</p>
              ) : (
                <p className="mt-0.5 text-slate-600">Delivery or collection both available — choose at checkout.</p>
              )}
              <p className="mt-1 text-xs text-gray-500">Pickup orders are packed at the clothing counter.</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
