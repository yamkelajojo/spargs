'use client'



import Link from 'next/link'

import SafeImage from '@/components/SafeImage'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import { ChevronRight, Minus, Plus, ShoppingCart } from '@/components/icons'

import type { Product } from '@/types'

import { useCartStore } from '@/stores/cart-store'

import { emitCartAdded } from '@/lib/cart-events'

import FavoriteHeart from '@/components/FavoriteHeart'

import { spring, ease } from '@/lib/motion/tokens'

import { formatZar } from '@/lib/money'

import { finalPrice, originalPrice, discountPercent, savingAmount } from '@/lib/discount'



interface Props {

  product: Product

  compact?: boolean

  index?: number

  /** Catalogue a card belongs to: Nxiba items live under /nxiba, groceries under /products. */

  hrefBase?: string

  /** Title override for grouped styles (the Nxiba style name without its size suffix). */

  displayName?: string

  /** Grey subtitle override for grouped styles (the Nxiba size list, e.g. "7 · 8 · 9"). */

  displayUnit?: string

  /** A style with several sizes cannot be quick-added blindly: link to the product page instead. */

  chooseSize?: boolean

}



/**

 * Product card — Apple-polished with dedicated animation.

 * Each card arrives with blur + y + scale, not just opacity.

 * Image has its own parallax scale, button has press spring.

 * Hover lifts with shadow, not just translate.

 */

export default function ProductCard({ product, compact = false, index = 0, hrefBase = '/products', displayName, displayUnit, chooseSize = false }: Props) {

  const title = displayName ?? product.name

  const subtitle = displayUnit ?? product.unit

  const addItem = useCartStore(s => s.addItem)

  const decrementItem = useCartStore(s => s.decrementItem)

  const quantity = useCartStore(s => s.items.find(item => item.product.id === product.id)?.quantity ?? 0)

  const shouldReduce = useReducedMotion()

  const price = finalPrice(product)
  const basePrice = originalPrice(product)
  const hasSale = price < basePrice
  const saveAmount = savingAmount(product)
  const pct = product.discount_percent ?? discountPercent(basePrice, price)

  return (

    <motion.div

      initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97, filter: 'blur(6px)' }}

      whileInView={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}

      viewport={{ once: true, margin: '-40px' }}

      transition={{

        type: 'spring',

        ...spring.apple,

        delay: index * 0.03,

      }}

      whileHover={shouldReduce ? undefined : { y: -6, scale: 1.01, transition: { type: 'spring', ...spring.snap } }}

      className="group h-full flex flex-col bg-white rounded-card border border-gray-100/80 overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.04),0_0_0_1px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.04)] transition-shadow duration-300"

    >

      <Link href={`${hrefBase}/${product.slug}`} className="block">

        <div className={`relative ${compact ? 'aspect-square' : 'aspect-[4/3]'} bg-gradient-to-br from-gray-50 to-gray-50/50 flex items-center justify-center p-3 overflow-hidden`}>

          {/* Subtle inner glow */}

          <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent pointer-events-none" />

          {/* SafeImage owns every missing/broken media path: a null src renders

              the branded placeholder (MEDIA_FALLBACK_PATH) exactly like every

              other image surface. Printing "No image" here instead was the one

              place a customer could read our internals. */}

          <motion.div

            initial={shouldReduce ? undefined : { scale: 0.92, filter: 'blur(4px)' }}

            whileInView={{ scale: 1, filter: 'blur(0px)' }}

            viewport={{ once: true }}

            transition={{ type: 'spring', ...spring.appleGentle, delay: index * 0.03 + 0.1 }}

            className="relative w-full h-full"

          >

            <SafeImage

              src={product.image}

              alt={title}

              fill

              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"

              className="object-contain transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.08]"

            />

          </motion.div>

{hasSale && (

            <motion.span

              initial={shouldReduce ? undefined : { opacity: 0, scale: 0.8, y: -8 }}

              animate={{ opacity: 1, scale: 1, y: 0 }}

              transition={{ type: 'spring', ...spring.appleBounce, delay: 0.1 }}

              className="absolute top-2.5 left-2.5 rounded-full bg-primary/90 px-2.5 py-1 text-[10px] font-bold text-white shadow-[0_2px_4px_rgba(37,75,59,0.2)] backdrop-blur-md"

            >

              {pct}% off

            </motion.span>

          )}

          <FavoriteHeart productId={product.id} />

        </div>

      </Link>



      <div className={compact ? 'p-2.5' : 'p-3 sm:p-3.5'}>

        <Link href={`${hrefBase}/${product.slug}`}>

          {!compact && subtitle && (

            <p className="text-xs uppercase tracking-wider text-gray-500/80 mb-1.5 truncate font-medium">{subtitle}</p>

          )}

          {/* Reserve exactly two lines (leading-snug = 1.375 × 2 = 2.75em) in

              every mode so cards stay the same height whether the title wraps

              or not — long names must not make a card taller than its

              neighbours in carousels and grids. */}

          <h3 className={`font-semibold ${compact ? 'text-xs' : 'text-[13px] sm:text-sm'} text-gray-900 line-clamp-2 leading-snug min-h-[2.75em] group-hover:text-primary transition-colors duration-200`}>{title}</h3>

        </Link>



        <div className="flex items-end justify-between gap-2 mt-2">

          <div className="flex flex-col gap-0.5 min-w-0">

            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">

              <span className={`font-bold ${compact ? 'text-sm' : 'text-sm sm:text-[15px]'} text-gray-900 tabular-nums tracking-tight`}>{formatZar(price)}</span>

              {hasSale && (

                <span className="text-[11px] sm:text-xs text-gray-400 line-through tabular-nums">{formatZar(basePrice)}</span>

              )}

            </div>

            {hasSale && !compact && (

              <motion.span

                initial={shouldReduce ? undefined : { opacity: 0, scale: 0.9 }}

                animate={{ opacity: 1, scale: 1 }}

                transition={{ delay: 0.15, type: 'spring', ...spring.snap }}

                className="inline-flex bg-primary/10 text-primary text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums w-fit"

              >

                Save {formatZar(saveAmount)}

              </motion.span>

            )}

          </div>



          {!compact && (

            <motion.div layout transition={{ type: 'spring', ...spring.press }} className="shrink-0">

              {chooseSize ? (

                <Link

                  href={`${hrefBase}/${product.slug}`}

                  aria-label={`Choose a size for ${title}`}

                  className="bg-primary text-white w-11 h-11 sm:w-10 sm:h-10 flex items-center justify-center rounded-button hover:bg-primary-dark shadow-[0_2px_8px_rgba(37,75,59,0.25)] hover:shadow-[0_4px_12px_rgba(37,75,59,0.35)] transition-all duration-200"

                >

                  <ChevronRight size={18} strokeWidth={1.75} />

                </Link>

              ) : (

              <AnimatePresence initial={false} mode="wait">

                {quantity === 0 ? (

                  <motion.button

                    key="add"

                    initial={shouldReduce ? false : { opacity: 0, scale: 0.82, x: 6 }}

                    animate={{ opacity: 1, scale: 1, x: 0 }}

                    exit={shouldReduce ? { opacity: 0 } : { opacity: 0, scale: 0.82, x: -6 }}

                    transition={{ duration: shouldReduce ? 0 : 0.16, ease: ease.apple }}

                    whileHover={shouldReduce ? undefined : { scale: 1.05 }}

                    whileTap={shouldReduce ? undefined : { scale: 0.92 }}

                    onClick={() => {

                      addItem(product)

                      emitCartAdded(product.name)

                    }}

                    aria-label={`Add ${product.name} to cart`}

                    className="bg-primary text-white w-11 h-11 sm:w-10 sm:h-10 flex items-center justify-center rounded-button hover:bg-primary-dark shadow-[0_2px_8px_rgba(37,75,59,0.25)] hover:shadow-[0_4px_12px_rgba(37,75,59,0.35)] transition-all duration-200"

                  >

                    <ShoppingCart size={16} strokeWidth={1.75} />

                  </motion.button>

                ) : (

                  <motion.div

                    key="quantity"

                    initial={shouldReduce ? false : { opacity: 0, scale: 0.88, x: 6 }}

                    animate={{ opacity: 1, scale: 1, x: 0 }}

                    exit={shouldReduce ? { opacity: 0 } : { opacity: 0, scale: 0.88, x: -6 }}

                    transition={{ duration: shouldReduce ? 0 : 0.16, ease: ease.apple }}

                    role="group"

                    aria-label={`Quantity for ${product.name}`}

                    className="inline-flex h-10 items-center gap-0.5 rounded-button border border-gray-200 bg-white p-0.5 shadow-sm"

                  >

                    <motion.button

                      whileTap={shouldReduce ? undefined : { scale: 0.9 }}

                      transition={{ type: 'spring', ...spring.press }}

                      onClick={() => decrementItem(product.id)}

                      aria-label={`Decrease quantity of ${product.name}`}

                      className="flex h-8 w-8 items-center justify-center rounded-button text-gray-600 transition-colors hover:bg-gray-100"

                    >

                      <Minus size={14} strokeWidth={2} />

                    </motion.button>

                    <AnimatePresence initial={false} mode="wait">

                      <motion.span

                        key={quantity}

                        initial={shouldReduce ? false : { opacity: 0, y: 4 }}

                        animate={{ opacity: 1, y: 0 }}

                        exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -4 }}

                        transition={{ duration: shouldReduce ? 0 : 0.12, ease: ease.apple }}

                        aria-live="polite"

                        aria-atomic="true"

                        className="w-5 text-center text-sm font-semibold tabular-nums text-gray-900"

                      >

                        {quantity}

                      </motion.span>

                    </AnimatePresence>

                    <motion.button

                      whileTap={shouldReduce || quantity >= 8 ? undefined : { scale: 0.9 }}

                      transition={{ type: 'spring', ...spring.press }}

                      onClick={() => addItem(product, 1)}

                      aria-label={`Increase quantity of ${product.name}`}

                      disabled={quantity >= 8}

                      className="flex h-8 w-8 items-center justify-center rounded-button bg-primary text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-300"

                    >

                      <Plus size={14} strokeWidth={2} />

                    </motion.button>

                  </motion.div>

                )}

              </AnimatePresence>

              )}

            </motion.div>

          )}

        </div>

      </div>

    </motion.div>

  )

}

