'use client'

import Link from 'next/link'
import { Modal, ModalContent, ModalDescription, ModalTitle } from '@/components/ui/modal'
import SafeImage from '@/components/SafeImage'
import { formatZar } from '@/lib/money'
import { useAuthStore } from '@/stores/auth-store'
import type { AdminSearchProduct } from '@/types'

interface ProductQuickViewProps {
  product: AdminSearchProduct | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Product details inside admin, opened from the search palette. This exists
 * so a product result never sends the admin out to the storefront page.
 */
export default function ProductQuickView({ product, open, onOpenChange }: ProductQuickViewProps) {
  const { user } = useAuthStore()

  const availability = product?.is_available
  const availabilityLabel =
    availability === true ? 'In stock' : availability === false ? 'Out of stock' : 'Availability varies by store'
  const availabilityClass =
    availability === true
      ? 'bg-emerald-50 text-emerald-700'
      : availability === false
        ? 'bg-red-50 text-red-600'
        : 'bg-gray-100 text-gray-500'

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="w-[min(30rem,calc(100vw-2rem))] p-0">
        <ModalTitle className="sr-only">{product?.name ?? 'Product'}</ModalTitle>
        <ModalDescription className="sr-only">Product details</ModalDescription>

        {product && (
          <div className="p-5">
            <div className="flex gap-4">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
                <SafeImage src={product.image} alt={product.name} fill sizes="96px" className="object-contain" />
              </div>
              <div className="min-w-0">
                {product.category && (
                  <p className="text-[10px] uppercase tracking-wider text-gray-400">{product.category}</p>
                )}
                <h2 className="font-semibold text-gray-900">{product.name}</h2>
                {product.unit && <p className="text-sm text-gray-500">{product.unit}</p>}
                <p className="mt-1 font-bold tabular-nums text-gray-900">{formatZar(product.price)}</p>
                <p className="text-xs text-gray-400">
                  {product.variants_count} variant{product.variants_count === 1 ? '' : 's'}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs">
              <span className={`rounded-full px-2.5 py-1 font-medium ${availabilityClass}`}>{availabilityLabel}</span>
              <span className="text-gray-400">
                In {product.orders.length}
                {product.orders.length >= 5 ? '+' : ''} recent order{product.orders.length === 1 ? '' : 's'}
              </span>
            </div>

            {user?.role === 'developer' && (
              <Link
                href="/admin/products"
                onClick={() => onOpenChange(false)}
                className="mt-4 inline-flex text-xs font-medium text-primary hover:underline"
              >
                Open in Products admin
              </Link>
            )}
          </div>
        )}
      </ModalContent>
    </Modal>
  )
}
