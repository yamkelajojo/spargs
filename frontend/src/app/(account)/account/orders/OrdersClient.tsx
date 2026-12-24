'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ChevronRight, Package, ArrowLeft } from '@/components/icons'
import { useAuthStore } from '@/stores/auth-store'
import { useOrders } from '@/lib/query'
import EmptyState from '@/components/EmptyState'
import { SpargsLoadingIndicator } from '@/components/brand/SpargsLoadingIndicator'
import ErrorNotice from '@/components/ErrorNotice'
import Select from '@/components/ui/select'
import { statusConfig } from '@/lib/motion/variants'
import { formatZar } from '@/lib/money'
import { formatDate } from '@/lib/dates'
import SafeImage from '@/components/SafeImage'
import { Modal, ModalClose, ModalContent, ModalDescription, ModalHeader, ModalTitle } from '@/components/ui/modal'
import type { Order } from '@/types'

/** Orders the account page shows before the "view all" modal takes over. */
const EMBEDDED_LIMIT = 4

/**
 * One order, summarised at a glance: identity + status, totals, address and
 * the products with their images. The whole card links to the order page,
 * which carries the complete detail.
 */
function OrderCard({ order }: { order: Order }) {
  const cfg = statusConfig[order.status] || statusConfig.pending
  const Icon = cfg.icon
  const items = order.items ?? []
  const shown = items.slice(0, 4)
  const hidden = items.length - shown.length
  const itemCount = items.reduce((n, item) => n + item.quantity, 0)

  return (
    <Link
      href={`/account/orders/${order.id}`}
      className="block bg-white border border-gray-100 rounded-xl p-4 sm:p-5 hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className={`w-10 h-10 rounded-full ${cfg.bg} flex items-center justify-center shrink-0`}>
            <Icon size={18} className={cfg.color} />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-sm font-semibold truncate">#{order.order_number}</p>
            <p className="text-xs text-gray-400">
              {formatDate(order.created_at)} · {itemCount} item{itemCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${cfg.bg} ${cfg.color}`}>
            {cfg.label}
          </span>
          <span className="text-sm font-semibold">{formatZar(order.total)}</span>
          <ChevronRight size={16} className="text-gray-300" />
        </div>
      </div>

      {order.delivery_address && (
        <p className="mt-3 text-xs text-gray-500 truncate">{order.delivery_address}</p>
      )}

      {shown.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {shown.map((item) => {
            const name = item.product_snapshot?.name ?? `Product ${item.product_id}`
            return (
              <div
                key={item.id}
                className="flex items-center gap-1.5 rounded-lg bg-gray-50 border border-gray-100 pl-1 pr-2 py-1 min-w-0 max-w-full"
              >
                <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded bg-white">
                  <SafeImage
                    src={item.product_snapshot?.image}
                    alt={name}
                    fill
                    sizes="28px"
                    className="object-contain p-0.5"
                  />
                </div>
                <span className="text-[11px] text-gray-600 truncate max-w-[7rem]">{name}</span>
                <span className="text-[10px] text-gray-400 shrink-0">×{item.quantity}</span>
              </div>
            )
          })}
          {hidden > 0 && (
            <span className="text-[11px] text-gray-400 shrink-0">+{hidden} more</span>
          )}
        </div>
      )}
    </Link>
  )
}

export default function OrdersClient({ embedded = false }: { embedded?: boolean } = {}) {
  // Auth bootstrap + redirect live in the (account) layout AuthGuard.
  const { isLoading: authLoading } = useAuthStore()
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest')
  const [allOpen, setAllOpen] = useState(false)
  const queryParams: Record<string, string> = {}
  if (statusFilter) queryParams.status = statusFilter
  if (sortOrder === 'oldest') queryParams.sort = 'oldest'
  const { data: orders = [], isLoading: loading, error, refetch, isFetching } = useOrders(Object.keys(queryParams).length ? queryParams : undefined)

  const Heading = embedded ? 'h2' : 'h1'

  if (authLoading || loading) {
    return (
      <div className={embedded ? 'py-6' : 'flex min-h-[40vh] items-center justify-center px-4 py-20'}>
        <SpargsLoadingIndicator size={40} />
      </div>
    )
  }

  const visibleOrders = embedded ? orders.slice(0, EMBEDDED_LIMIT) : orders
  const hasMore = embedded && orders.length > EMBEDDED_LIMIT

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Heading className={`font-display font-bold mb-2 ${embedded ? 'text-2xl' : 'text-3xl'}`}>Orders</Heading>

        {!embedded && (
          <div className="grid grid-cols-2 gap-2 mb-6 sm:flex sm:flex-wrap sm:gap-3">
            <Select
              ariaLabel="Filter by status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: '', label: 'All statuses' },
                { value: 'pending', label: 'Pending' },
                { value: 'confirmed', label: 'Confirmed' },
                { value: 'retrying', label: 'Finding Rider' },
                { value: 'preparing', label: 'Preparing' },
                { value: 'ready', label: 'Ready for Pickup' },
                { value: 'out_for_delivery', label: 'Out for Delivery' },
                { value: 'delivered', label: 'Delivered' },
                { value: 'cancelled', label: 'Cancelled' },
              ]}
              placeholder="All statuses"
              className="w-full sm:w-48"
            />
            <Select
              ariaLabel="Sort orders"
              value={sortOrder}
              onChange={v => setSortOrder(v as 'newest' | 'oldest')}
              options={[
                { value: 'newest', label: 'Newest first' },
                { value: 'oldest', label: 'Oldest first' },
              ]}
              className="w-full sm:w-40"
            />
          </div>
        )}

        {!embedded && (
          <Link
            href="/account"
            className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-primary transition-colors"
          >
            <ArrowLeft size={14} /> Back
          </Link>
        )}

        {error && (
          <div className="mb-6">
            <ErrorNotice
              title="We couldn't load your orders"
              error={error}
              onRetry={() => refetch()}
              retrying={isFetching}
            />
          </div>
        )}

        {orders.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <EmptyState
              icon={Package}
              title="No orders yet"
              caption="Place your first order and it will show up here."
              action={
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-lg font-medium hover:bg-primary-dark transition-colors"
                >
                  Start shopping
                </Link>
              }
            />
          </motion.div>
        ) : (
          <>
            <div className="space-y-4">
              {visibleOrders.map((order, i) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <OrderCard order={order} />
                </motion.div>
              ))}
            </div>

            {hasMore && (
              <button
                type="button"
                onClick={() => setAllOpen(true)}
                className="mt-4 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              >
                View all {orders.length} orders
              </button>
            )}
          </>
        )}
      </motion.div>

      {/* The full list, for when the account page trims to EMBEDDED_LIMIT. */}
      <Modal open={allOpen} onOpenChange={setAllOpen}>
        <ModalContent className="w-full max-w-2xl max-h-[85vh]">
          <ModalHeader className="px-5 pt-5 pb-3 border-b border-gray-100">
            <ModalTitle>All orders</ModalTitle>
            <ModalDescription>
              {orders.length} order{orders.length === 1 ? '' : 's'} · open one for the full detail
            </ModalDescription>
          </ModalHeader>
          <ModalClose />
          <div className="p-4 space-y-3 overflow-y-auto" style={{ maxHeight: 'calc(85vh - 90px)' }}>
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        </ModalContent>
      </Modal>
    </div>
  )
}
