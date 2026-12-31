'use client'

import { useCallback, useRef, useState } from 'react'
import { motion } from 'motion/react'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

import SafeImage from '@/components/SafeImage'

import { Calendar, Clock, Tag, ShoppingCart, ChevronRight, X } from '@/components/icons'

import ProductCard from '@/components/ProductCard'

import { useCartStore } from '@/stores/cart-store'

import { emitCartAdded } from '@/lib/cart-events'

import { useSpecials, useStores } from '@/lib/query'

import { fadeUp, stagger } from '@/lib/motion/variants'

import { formatDate } from '@/lib/dates'

import { formatZar } from '@/lib/money'

import { toast } from "sonner"

import type { Product } from '@/types'


function VariantPicker({ product, selectedId, onSelect }: { product: Product; selectedId?: number; onSelect: (variant: ProductVariant) => void }) {

  const variants = product.variants?.filter(v => v.in_stock) ?? []

  if (variants.length === 0) return null

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 mb-3">
      <p className="text-xs font-semibold text-gray-900 mb-3 uppercase tracking-wide">
        Choose a size for {product.name}
      </p>
      <div className="flex flex-wrap gap-2">
        {variants.map(variant => (
          <button
            key={variant.id}
            type="button"
            aria-pressed={selectedId === variant.id}
            onClick={() => onSelect(variant)}
            className={`flex items-center justify-center gap-2 min-w-[120px] px-4 py-2.5 border rounded-lg text-sm hover:border-primary hover:text-primary transition-colors ${selectedId === variant.id ? 'border-primary text-primary bg-gray-50' : 'border-gray-200 text-gray-700 bg-white'}`}
          >
            {variant.variant_label ?? variant.name}
            <span className="text-[10px] text-gray-400 ml-auto">{formatZar(variant.price)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}


type ProductVariant = {
  id: number
  name: string
  slug: string
  variant_label: string | null
  unit: string
  price: number
  effective_price: number | null
  image: string | null
  in_stock: boolean
  stores?: Product['stores']
}


export default function SpecialsClient() {

  const router = useRouter()

  const [selectedStoreId, setSelectedStoreId] = useState<number | null>(null)

  const { data: specials = [], isLoading: loading, error } = useSpecials(selectedStoreId)

  const { data: stores = [] } = useStores()

  const addItem = useCartStore(s => s.addItem)

  const fetchError = error ? "Couldn't load specials" : null

  const storeSelector = (
    <label className="mb-6 flex items-center gap-3 text-sm text-gray-700">
      Store
      <select value={selectedStoreId ?? ''} onChange={e => setSelectedStoreId(e.target.value ? Number(e.target.value) : null)} className="rounded-lg border border-gray-200 bg-white px-3 py-2">
        <option value="">All stores</option>
        {stores.filter(store => store.is_active).map(store => <option key={store.id} value={store.id}>{store.name}</option>)}
      </select>
    </label>
  )

  const [bulkAddSale, setBulkAddSale] = useState<{ id: number; title: string; products: Product[] } | null>(null)

  const [variantSelections, setVariantSelections] = useState<Record<number, number>>({})

  const [adding, setAdding] = useState(false)

  // Guards against a repeat click re-entering executeBulkAdd while the first
  // bulk add is still being processed (the `adding` state flips back
  // synchronously, so it cannot by itself block a rapid double-click).
  const bulkAddInFlight = useRef(false)


  const productsNeedingVariants = (products: Product[]) =>

    products.filter(p => p.variants?.some(v => v.in_stock))


  // All variant-required products have an explicit shopper selection, so the
  // confirm button can be enabled. Nothing is preselected.
  const allVariantsSelected = (products: Product[]) =>

    productsNeedingVariants(products).every(p => variantSelections[p.id] != null)


  const handleBulkAddClick = (special: { id: number; title: string; products: Product[] }) => {

    const needsVariant = productsNeedingVariants(special.products)

    if (needsVariant.length > 0) {

      setBulkAddSale(special)

      // Deliberately do NOT preselect any variant: the shopper must make an
      // explicit choice for every item that needs one before confirming.
      setVariantSelections({})

    } else {

      setBulkAddSale(null)

      void executeBulkAdd(special)

    }

  }


  const executeBulkAdd = useCallback((special: { id: number; title: string; products: Product[] }) => {

    // Ignore a repeat click while a bulk add is already being processed.
    if (bulkAddInFlight.current) return

    bulkAddInFlight.current = true

    setAdding(true)

    const added: string[] = []

    const skipped: string[] = []

    const limited: string[] = []

    for (const product of special.products) {

      // Skip products with no available store stock.
      if (!product.stores?.some(s => s.is_available)) {

        skipped.push(product.name)

        continue

      }

      let target = product

      // If the product has variants and the shopper picked one, swap to that
      // variant's product shape so the cart line carries the right SKU/price.
      const selectedVariantId = variantSelections[product.id]

      if (selectedVariantId != null) {

        const variant = product.variants?.find(v => v.id === selectedVariantId)

        if (variant) {

          target = {

            ...product,

            id: variant.id,

            slug: variant.slug,

            name: variant.variant_label ?? variant.name,

            price: variant.price,

            // The variant's own effective price (or its price) becomes the
            // line's sale price. effective_price is nulled so the parent
            // product's resolved discount never carries over onto the variant.
            sale_price: variant.effective_price ?? variant.price,

            effective_price: null,

            unit: variant.unit,

            image: variant.image ?? product.image,

            stores: variant.stores ?? product.stores,

          }

        }

      }

      const result = addItem(target)

      if (!result.added) {

        // Line already at the quantity cap: report it as skipped instead of
        // counting it as a successful addition.
        limited.push(target.name)

        continue

      }

      added.push(target.name)

      emitCartAdded(target.name)

    }

    setAdding(false)

    setBulkAddSale(null)

    setVariantSelections({})

    // Release the in-flight guard after the current event flush so a genuine
    // repeat click can proceed, but ignore one that lands in the same tick.
    setTimeout(() => {
      bulkAddInFlight.current = false
    }, 0)

    if (added.length > 0) {

      toast.success(`${added.length} item${added.length === 1 ? "" : "s"} from “${special.title}” added to cart`, {

        description: "Check your cart to review.",

        action: {

          label: "View cart",

          onClick: () => router.push('/cart'),

        },

      })

    }

    if (limited.length > 0) {

      toast.error(`At quantity limit: ${limited.join(", ")}`, {

        description: "These items are already at the maximum of 8 in your cart.",

      })

    }

    if (skipped.length > 0) {

      toast.error(`Out of stock: ${skipped.join(", ")}`, {

        description: "These items were skipped.",

      })

    }

  }, [addItem, variantSelections])


  const handleVariantSelect = (productId: number, variantId: number) => {

    setVariantSelections(prev => ({ ...prev, [productId]: variantId }))

  }


  const handleConfirmBulkAdd = () => {

    if (!bulkAddSale) return

    void executeBulkAdd(bulkAddSale)

  }


  if (fetchError) {

    return (

      <div className="text-center py-16 text-red-500">

        <p className="text-lg font-medium">{fetchError}</p>

        <p className="text-sm mt-1">Give it another try in a moment.</p>

      </div>

    )

  }

  if (loading) {

    return (

      <div className="space-y-12">

        {Array.from({ length: 2 }).map((_, i) => (

          <div key={i} className="space-y-4">

            <div className="h-40 bg-gray-50 rounded-xl animate-pulse" />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

              {Array.from({ length: 4 }).map((_, j) => (

                <div key={j} className="aspect-square bg-gray-50 rounded-xl animate-pulse" />

              ))}

            </div>

          </div>

        ))}

      </div>

    )

  }

  if (specials.length === 0) {

    return (

      <div>
        {storeSelector}
      <motion.div

        initial={{ opacity: 0, scale: 0.8, filter: 'blur(8px)' }}

        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}

        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}

        className="text-center py-16 text-gray-500"

      >

        <Tag size={40} className="mx-auto mb-3 opacity-50" />

        <p className="text-lg">No specials right now</p>

        <p className="text-sm mt-1">Check back soon for new deals.</p>

      </motion.div>
      </div>

    )

  }

  return (

    <>

      <div className="max-w-7xl mx-auto px-4 py-8">

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>

          <h1 className="font-display text-2xl sm:text-4xl font-bold mb-2">Specials</h1>

          <p className="text-gray-500 mb-8">Limited-time offers on your favourite products.</p>

        </motion.div>

        {storeSelector}
        <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-16">

          {specials.map(special => {

            const active = new Date(special.start_date) <= new Date() && new Date(special.end_date) >= new Date()

            const saleProducts = special.products ?? []

            return (

              <motion.div key={special.id} variants={fadeUp}>

                {special.banner_image && (

                  <div className="relative aspect-[16/9] sm:aspect-[3/1] rounded-xl overflow-hidden mb-6">

                    <SafeImage

                      src={special.banner_image}

                      alt={special.title}

                      fill

                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 1200px"

                      className="object-cover"

                    />

                      <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent flex items-center p-4 sm:p-8">

                      <div>

                        <h2 className="font-display text-lg sm:text-2xl md:text-3xl font-bold text-white mb-2">

                          {special.title}

                        </h2>

                        {special.description && (

                          <p className="text-white/80 text-sm max-w-lg">{special.description}</p>

                        )}

                      </div>

                    </div>

                  </div>

                )}

                {!special.banner_image && (

                  <div className="mb-4">

                    <h2 className="font-display text-lg sm:text-2xl font-bold">{special.title}</h2>

                    {special.description && (

                      <p className="text-gray-500 text-sm mt-1">{special.description}</p>

                    )}

                  </div>

                )}

                <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-xs ${special.banner_image ? 'mb-6' : 'mb-4'}`}>

                  <div className="flex items-center gap-1.5 text-gray-400">

                    <Calendar size={14} />

                    <span>{formatDate(special.start_date)} — {formatDate(special.end_date)}</span>

                  </div>

                  <span className={`px-2 py-0.5 rounded-full font-medium ${

                    active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-green-700'

                  }`}>

                    {active ? 'Active' : 'Ended'}

                  </span>

                  <Link

                    href={`/specials/${special.slug}`}

                    className="ml-auto text-primary hover:underline font-medium"

                  >

                    View sale →

                  </Link>

                </div>

                {saleProducts.length > 0 && (

                  <>

                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">

                      {saleProducts.map(product => (

                        <ProductCard key={product.id} product={product} />

                      ))}

                    </div>

                    <div className="mt-4">

                      <button

                        type="button"

                        disabled={adding}

                        onClick={() => handleBulkAddClick({ id: special.id, title: special.title, products: saleProducts })}

                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 transition-colors"

                      >

                        <ShoppingCart size={14} />

                        {adding ? "Adding…" : "Add sale items to cart"}

                      </button>

                    </div>

                  </>

                )}

              </motion.div>

            )

          })}

        </motion.div>

      </div>

      {/* Variant selection overlay for bulk add */}

      {bulkAddSale && productsNeedingVariants(bulkAddSale.products).length > 0 && (

        <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true" aria-label="Choose options">

          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setBulkAddSale(null)} />

          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 animate-in fade-in slide-in-from-bottom-2">

            <div className="flex items-center justify-between mb-6">

              <h2 className="text-lg font-bold text-gray-900">Choose options</h2>

              <button

                type="button"

                onClick={() => setBulkAddSale(null)}

                className="text-gray-400 hover:text-gray-900"

              >

                <X size={20} />

              </button>

            </div>

            <p className="text-sm text-gray-600 mb-6">

              Pick one option for each item before adding “{bulkAddSale.title}” to your cart.

            </p>

            <div className="space-y-4">

              {productsNeedingVariants(bulkAddSale.products).map(product => (

                <div key={product.id}>

                  <VariantPicker

                    product={product}

                    selectedId={variantSelections[product.id]}

                    onSelect={(variant) => handleVariantSelect(product.id, variant.id)}

                  />

                </div>

              ))}

            </div>

            <div className="mt-8 flex items-center justify-between gap-3">

              <button

                type="button"

                onClick={() => setBulkAddSale(null)}

                className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg"

              >

                Cancel

              </button>

              <button

                type="button"

                disabled={adding || !allVariantsSelected(bulkAddSale.products)}

                onClick={handleConfirmBulkAdd}

                className="px-4 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary-dark rounded-lg disabled:opacity-50"

              >

                {adding ? "Adding…" : "Add to cart"}

              </button>

            </div>

          </div>

        </div>

      )}

    </>

  )

}
