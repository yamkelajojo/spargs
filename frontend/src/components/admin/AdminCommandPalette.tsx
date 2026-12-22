'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Modal, ModalContent, ModalDescription, ModalTitle } from '@/components/ui/modal'
import { useAdminSearch } from '@/lib/query'
import { Search, ShoppingCart, Package, Bike, Users, ChevronDown, ChevronRight } from '@/components/icons'
import { orderStatusLabel, roleLabel } from '@/lib/labels'
import type { AdminSearchProduct, AdminSearchResults } from '@/types'
import ProductQuickView from './ProductQuickView'

/**
 * Admin-wide search palette (the anime.js docs search, adapted).
 *
 * One debounced query feeds a single grouped endpoint; tabs narrow to one
 * entity. Keyboard-first: Ctrl/⌘+K opens it from anywhere in admin, arrows
 * move, Enter activates, Escape closes. Rows never navigate the admin out
 * to the storefront: product results open a quick view modal instead.
 */

type Tab = 'all' | 'orders' | 'products' | 'riders' | 'people'

interface AdminCommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const GROUP_ACCENT: Record<string, string> = {
  orders: 'text-primary border-primary',
  products: 'text-accent border-accent',
  riders: 'text-emerald-600 border-emerald-600',
  people: 'text-violet-600 border-violet-600',
  specials: 'text-amber-600 border-amber-600',
  stores: 'text-slate-500 border-slate-500',
}

const GROUP_LABEL: Record<string, string> = {
  orders: 'Orders',
  products: 'Products',
  riders: 'Riders',
  people: 'People',
  specials: 'Specials',
  stores: 'Stores',
}

const GROUP_ORDER = ['orders', 'products', 'riders', 'people', 'specials', 'stores'] as const

type GroupKey = (typeof GROUP_ORDER)[number]

interface DisplayRow {
  id: number
  title: string
  secondary: string
}

interface FlatRow extends DisplayRow {
  group: GroupKey
}

/** Flatten a group into the common row shape the list (and keyboard) works on. */
function rowsForGroup(results: AdminSearchResults, key: GroupKey): DisplayRow[] {
  switch (key) {
    case 'orders':
      return results.orders.items.map((o) => ({ id: o.id, title: o.order_number, secondary: o.customer_name ?? orderStatusLabel(o.status) }))
    case 'products':
      return results.products.items.map((p) => ({ id: p.id, title: p.name, secondary: p.unit ?? p.category ?? '' }))
    case 'riders':
      return results.riders.items.map((r) => ({ id: r.id, title: r.name ?? `Rider #${r.id}`, secondary: r.store ?? r.email ?? '' }))
    case 'people':
      return results.people.items.map((p) => ({ id: p.id, title: p.name, secondary: roleLabel(p.role) }))
    case 'specials':
      return results.specials.items.map((s) => ({ id: s.id, title: s.title, secondary: s.is_active ? 'active' : 'inactive' }))
    case 'stores':
      return results.stores.items.map((s) => ({ id: s.id, title: s.name, secondary: s.slug }))
  }
}

const rowDomId = (row: FlatRow) => `admin-search-${row.group}-${row.id}`

/** Where each entity type leads. Products are handled separately (modal). */
const GROUP_HREF: Record<Exclude<GroupKey, 'products'>, string> = {
  orders: '/admin/orders',
  riders: '/admin/riders',
  people: '/admin/users',
  specials: '/admin/specials',
  stores: '/admin/stores',
}

const GROUP_ICON: Record<GroupKey, React.ReactNode> = {
  orders: <ShoppingCart size={14} />,
  products: <Package size={14} />,
  riders: <Bike size={14} />,
  people: <Users size={14} />,
  specials: <Users size={14} />,
  stores: <Users size={14} />,
}

export default function AdminCommandPalette({ open, onOpenChange }: AdminCommandPaletteProps) {
  const router = useRouter()
  const [value, setValue] = useState('')
  const [debounced, setDebounced] = useState('')
  const [tab, setTab] = useState<Tab>('all')
  const [activeIndex, setActiveIndex] = useState(0)
  const [expandedProductId, setExpandedProductId] = useState<number | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<AdminSearchProduct | null>(null)

  // Debounce keystrokes into the query text: fast typing produces one request
  // for the settled value, and TanStack keys each result by its own query, so
  // a late response for an older text can never render under the newer one.
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), 200)
    return () => clearTimeout(timer)
  }, [value])

  const trimmed = debounced.trim()
  const query = trimmed.length >= 2 ? trimmed : ''
  const { data, isLoading, isError, refetch } = useAdminSearch(query)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpenChange(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onOpenChange])

  const tabs = useMemo(() => {
    if (!data) return [{ id: 'all' as Tab, label: 'All', count: 0 }]
    const entries: Array<{ id: Tab; label: string; count: number }> = [
      { id: 'all', label: 'All', count: GROUP_ORDER.reduce((sum, key) => sum + data[key].total, 0) },
      { id: 'orders', label: 'Orders', count: data.orders.total },
      { id: 'products', label: 'Products', count: data.products.total },
      { id: 'riders', label: 'Riders', count: data.riders.total },
      { id: 'people', label: 'People', count: data.people.total },
    ]
    return entries.filter((entry) => entry.id === 'all' || entry.count > 0)
  }, [data])

  const visibleGroups = useMemo(() => {
    if (!data) return []
    return GROUP_ORDER.filter((key) => {
      if (tab !== 'all' && key !== tab) return false
      return data[key].total > 0
    })
  }, [data, tab])

  const rows = useMemo<FlatRow[]>(() => {
    if (!data) return []
    return visibleGroups.flatMap((group) =>
      rowsForGroup(data, group).map((row) => ({ ...row, group })),
    )
  }, [data, visibleGroups])

  // A new query or tab is a new list: start the highlight at the top.
  useEffect(() => {
    setActiveIndex(0)
  }, [tab, query])

  const allEmpty = data && GROUP_ORDER.every((key) => data[key].total === 0)
  const activeRow = rows[Math.min(activeIndex, rows.length - 1)]

  const activate = (row: FlatRow) => {
    if (row.group === 'products') {
      const product = data?.products.items.find((p) => p.id === row.id)
      if (product) setSelectedProduct(product)
      return
    }
    router.push(GROUP_HREF[row.group])
    onOpenChange(false)
  }

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => (rows.length ? (index + 1) % rows.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => (rows.length ? (index - 1 + rows.length) % rows.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (activeRow) activate(activeRow)
    } else if (event.key === 'Escape') {
      onOpenChange(false)
    }
  }

  return (
    <>
      <Modal open={open} onOpenChange={onOpenChange}>
        <ModalContent className="top-[12vh] w-[min(40rem,calc(100vw-2rem))] -translate-y-0 overflow-hidden p-0">
          <ModalTitle className="sr-only">Admin search</ModalTitle>
          <ModalDescription className="sr-only">
            Search orders, products, riders, people, specials and stores.
          </ModalDescription>

          <div className="flex items-center gap-2.5 border-b border-gray-100 px-4 py-3">
            <Search size={16} className="shrink-0 text-gray-400" aria-hidden="true" />
            <input
              autoFocus
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder="Search orders, products, riders…"
              aria-label="Search admin"
              aria-activedescendant={activeRow ? rowDomId(activeRow) : undefined}
              className="w-full bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400"
            />
            <kbd className="hidden shrink-0 rounded border border-gray-200 px-1.5 py-0.5 text-[10px] text-gray-400 sm:inline">
              Esc
            </kbd>
          </div>

          <div role="tablist" aria-label="Filter results" className="flex gap-1 border-b border-gray-100 px-3 py-2">
            {tabs.map((entry) => (
              <button
                key={entry.id}
                role="tab"
                aria-selected={tab === entry.id}
                onClick={() => setTab(entry.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  tab === entry.id ? 'bg-primary text-white' : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                {entry.label}
                {entry.id !== 'all' && entry.count > 0 && <span className="ml-1 opacity-60">{entry.count}</span>}
              </button>
            ))}
          </div>

          <div className="max-h-[55vh] overflow-y-auto pb-2">
            {query === '' ? (
              <p className="px-4 py-8 text-center text-sm text-gray-400">
                Type at least 2 characters to search orders, products, riders, people, specials and stores.
              </p>
            ) : isLoading ? (
              <div className="space-y-2 px-3 py-3" aria-hidden="true">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-9 animate-pulse rounded-lg bg-gray-50" />
                ))}
              </div>
            ) : isError ? (
              <div role="alert" className="px-4 py-8 text-center">
                <p className="text-sm font-medium text-gray-700">Search is unavailable right now.</p>
                <button
                  onClick={() => void refetch()}
                  className="mt-2 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-primary hover:bg-gray-50"
                >
                  Try again
                </button>
              </div>
            ) : allEmpty ? (
              <p className="px-4 py-8 text-center text-sm text-gray-400">
                No results for &ldquo;{query}&rdquo;.
              </p>
            ) : (
              visibleGroups.map((group) => (
                <section key={group} aria-label={GROUP_LABEL[group]}>
                  <h3
                    className={`sticky top-0 bg-white/95 px-4 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider backdrop-blur ${GROUP_ACCENT[group].split(' ')[0]}`}
                  >
                    {GROUP_LABEL[group]}
                  </h3>
                  <ul>
                    {rowsForGroup(data!, group).map((row) => {
                      const isProduct = group === 'products'
                      return (
                        <li key={`${group}-${row.id}`}>
                          <div className="mx-3 my-0.5 flex items-center">
                            <button
                              id={rowDomId({ ...row, group })}
                              aria-selected={activeRow?.group === group && activeRow.id === row.id}
                              onMouseEnter={() => setActiveIndex(rows.findIndex((r) => r.group === group && r.id === row.id))}
                              onClick={() => activate({ ...row, group })}
                              className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg border-l-2 py-1.5 pl-2.5 pr-2 text-left transition-colors ${GROUP_ACCENT[group].split(' ')[1]} ${
                                activeRow?.group === group && activeRow.id === row.id ? 'bg-gray-50' : ''
                              }`}
                            >
                              <span className="shrink-0 text-gray-400">{GROUP_ICON[group]}</span>
                              <span className="min-w-0 flex-1 truncate text-sm text-gray-800">{row.title}</span>
                              <span className="shrink-0 truncate text-[11px] text-gray-400">{row.secondary}</span>
                            </button>
                            {isProduct && (
                              <button
                                aria-label={`${expandedProductId === row.id ? 'Hide' : 'Show'} orders for ${row.title}`}
                                aria-expanded={expandedProductId === row.id}
                                onClick={() => setExpandedProductId((id) => (id === row.id ? null : row.id))}
                                className="ml-1 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                              >
                                {expandedProductId === row.id ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                              </button>
                            )}
                          </div>
                          {isProduct && expandedProductId === row.id && (
                            <div className="mx-3 mb-1.5 ml-8 rounded-lg border border-gray-100 bg-gray-50/60 px-2.5 py-2">
                              {(data?.products.items.find((p) => p.id === row.id)?.orders.length ?? 0) === 0 ? (
                                <p className="text-[11px] text-gray-400">No orders yet</p>
                              ) : (
                                <ul className="space-y-1">
                                  {data?.products.items.find((p) => p.id === row.id)?.orders.map((order) => (
                                    <li key={order.id}>
                                      <button
                                        onClick={() => {
                                          router.push('/admin/orders')
                                          onOpenChange(false)
                                        }}
                                        className="flex w-full items-center justify-between rounded px-1 py-0.5 text-[11px] text-gray-600 hover:bg-white hover:text-primary"
                                      >
                                        <span className="font-medium">{order.order_number}</span>
                                        <span className="text-gray-400">{orderStatusLabel(order.status)}</span>
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))
            )}
          </div>
        </ModalContent>
      </Modal>

      <ProductQuickView
        product={selectedProduct}
        open={selectedProduct !== null}
        onOpenChange={(next) => {
          if (!next) setSelectedProduct(null)
        }}
      />
    </>
  )
}
