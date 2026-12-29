'use client'

import Link from 'next/link'
import { motion, AnimatePresence } from 'motion/react'

import SafeImage from '@/components/SafeImage'
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from '@/components/icons'
import AnimatedNumber from '@/components/AnimatedNumber'
import { formatZar } from '@/lib/money'
import { spring } from '@/lib/motion/tokens'
import type { CartItem } from '@/types'

interface CartListProps {
  items: CartItem[]
  onRemove: (item: CartItem) => void
  onDecrement: (item: CartItem) => void
  onAdd: (productId: number) => void
  shouldReduce: boolean
}

function CartList({
  items,
  onRemove,
  onDecrement,
  onAdd,
  shouldReduce,
}: CartListProps) {
  if (items.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-card border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)]">
        <motion.div
          initial={shouldReduce ? undefined : { scale: 0.8, rotate: -4 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', ...spring.appleBounce, delay: 0.15 }}
        >
          <ShoppingBag size={48} className="mx-auto text-gray-200 mb-4" />
        </motion.div>
        <h2 className="text-[15px] font-semibold text-gray-900 tracking-tight mb-2">Your cart is empty</h2>
        <p className="text-[13px] text-gray-500 mb-6 leading-relaxed max-w-[28ch] mx-auto">
          Add something from the members&apos; range to get started.
        </p>
        <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} transition={{ type: 'spring', ...spring.press }}>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 bg-gray-900 text-white px-6 py-2.5 rounded-full text-[13px] font-semibold hover:bg-black shadow-[0_2px_8px_rgba(0,0,0,0.15)] transition-colors"
          >
            Browse Products <ArrowRight size={16} />
          </Link>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="space-y-1 bg-white rounded-card border border-gray-100/80 shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-2 sm:p-3">
      <AnimatePresence initial={false}>
        {items.map((item, idx) => {
          const price =
            Number(item.product.effective_price ?? item.product.sale_price ?? item.product.price)

          return (
            <motion.div
              key={item.product.id}
              layout
              variants={{
                hidden: shouldReduce ? { opacity: 0 } : { opacity: 0, y: 12, filter: 'blur(4px)' },
                visible: {
                  opacity: 1,
                  y: 0,
                  filter: 'blur(0px)',
                  transition: { duration: 0.35, ease: 'easeInOut' },
                },
              }}
              initial="hidden"
              animate="visible"
              exit={{
                opacity: 0,
                x: 20,
                height: 0,
                marginBottom: 0,
                filter: 'blur(4px)',
                transition: { duration: 0.25, ease: 'easeInOut' },
              }}
              transition={{ delay: idx * 0.03 }}
              className="flex items-start gap-3 py-4 px-2 sm:px-3 rounded-button hover:bg-gray-50/80 transition-colors border border-transparent hover:border-gray-100 sm:items-center sm:gap-4"
            >
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 bg-gray-50 rounded-button flex-shrink-0 flex items-center justify-center overflow-hidden border border-gray-100/50">
                {item.product.image ? (
                  <SafeImage src={item.product.image} alt={item.product.name} fill sizes="64px" className="object-cover" />
                ) : (
                  <ShoppingBag size={20} className="text-gray-300" />
                )}
              </div>

              <div className="flex-1 min-w-0 pt-0.5">
                <p className="text-[13px] font-semibold tracking-tight line-clamp-2 sm:truncate text-gray-900">
                  {item.product.name}
                </p>
                {item.product.unit && (
                  <p className="text-[11px] text-gray-500 mt-0.5 tracking-wide">{item.product.unit}</p>
                )}
                <p className="text-[13px] font-bold text-primary mt-1 sm:mt-0.5 tabular-nums">
                  {formatZar(price)}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-4">
                <p className="order-1 text-right text-sm sm:w-20 text-[14px] font-bold tabular-nums tracking-tight sm:order-2">
                  <span className="tabular-nums">
                    {'R '}<AnimatedNumber value={price * item.quantity} precision={2} format={(v: number) => v.toFixed(2)} />
                  </span>
                </p>

                <div className="order-2 flex items-center gap-1.5 sm:order-1 bg-white rounded-full border border-gray-200 p-0.5 shadow-sm">
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                    onClick={() => onDecrement(item)}
                    aria-label={`Decrease quantity of ${item.product.name}`}
                    className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors touch-manipulation"
                  >
                    <Minus size={13} strokeWidth={2.2} />
                  </motion.button>
                  <span className="w-7 text-center text-[13px] font-semibold tabular-nums">
                    <AnimatedNumber value={item.quantity} precision={0} stiffness={260} damping={26} />
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                    onClick={() => onAdd(item.product.id)}
                    aria-label={`Increase quantity of ${item.product.name}`}
                    className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-900 text-white hover:bg-black transition-colors shadow-sm touch-manipulation"
                  >
                    <Plus size={13} strokeWidth={2.2} />
                  </motion.button>
                </div>

                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                  onClick={() => onRemove(item)}
                  aria-label={`Remove ${item.product.name} from cart`}
                  className="order-3 p-1.5 text-gray-300 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={15} strokeWidth={1.75} />
                </motion.button>
              </div>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

export default CartList
