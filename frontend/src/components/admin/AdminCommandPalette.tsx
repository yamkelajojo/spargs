'use client'

import { useEffect, useMemo, useState } from 'react'
import { Modal, ModalContent, ModalDescription, ModalTitle } from '@/components/ui/modal'
import { useAdminSearch } from '@/lib/query'
import { Search, ShoppingCart, Package, Bike, Users } from '@/components/icons'
import type { AdminSearchResults } from '@/types'

/**
 * Admin-wide search palette (the anime.js docs search, adapted).
 *
 * One debounced query feeds a single grouped endpoint; tabs narrow to one
 * entity. Keyboard-first: Ctrl/⌘+K opens it from anywhere in admin, Escape
 * closes it. Rows never navigate the admin out to the storefront.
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

/** Flatten a group into the common row shape the list (and keyboard) works on. */
function rowsForGroup(results: AdminSearchResults, key: GroupKey): DisplayRow[] {
  switch (key) {
    case 'orders':
      return results.orders.items.map((o) => ({ id: o.id, title: o.order_number, secondary: o.customer_name ?? o.status.replace(/_/g, ' ') }))
    case 'products':
      return results.products.items.map((p) => ({ id: p.id, title: p.name, secondary: p.unit ?? p.category ?? '' }))
    case 'riders':
      return results.riders.items.map((r) => ({ id: r.id, title: r.name ?? `Rider #${r.id}`, secondary: r.store ?? r.email ?? '' }))
    case 'people':
      return results.people.items.map((p) => ({ id: p.id, title: p.name, secondary: p.role }))
    case 'specials':
      return results.specials.items.map((s) => ({ id: s.id, title: s.title, secondary: s.is_active ? 'active' : 'inactive' }))
    case 'stores':
      return results.stores.items.map((s) => ({ id: s.id, title: s.name, secondary: s.slug }))
  }
}

export default function AdminCommandPalette({ open, onOpenChange }: AdminCommandPaletteProps) {
  const [value, setValue] = useState('')
  const [debounced, setDebounced] = useState('')
  const [tab, setTab] = useState<Tab>('all')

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

  const allEmpty = data && GROUP_ORDER.every((key) => data[key].total === 0)

  return (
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
            onKeyDown={(event) => {
              if (event.key === 'Escape') onOpenChange(false)
            }}
            placeholder="Search orders, products, riders…"
            aria-label="Search admin"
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
            visibleGroups.map((key) => (
              <section key={key} aria-label={GROUP_LABEL[key]}>
                <h3
                  className={`sticky top-0 bg-white/95 px-4 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider backdrop-blur ${GROUP_ACCENT[key].split(' ')[0]}`}
                >
                  {GROUP_LABEL[key]}
                </h3>
                <ul>
                  {rowsForGroup(data!, key).map((row) => (
                    <li key={row.id}>
                      <div className={`mx-3 my-0.5 flex items-center gap-2.5 rounded-lg border-l-2 py-1.5 pl-2.5 pr-2 ${GROUP_ACCENT[key].split(' ')[1]}`}>
                        <span className="shrink-0 text-gray-400">
                          {key === 'orders' ? (
                            <ShoppingCart size={14} />
                          ) : key === 'products' ? (
                            <Package size={14} />
                          ) : key === 'riders' ? (
                            <Bike size={14} />
                          ) : (
                            <Users size={14} />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm text-gray-800">{row.title}</span>
                        <span className="shrink-0 truncate text-[11px] text-gray-400">{row.secondary}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </ModalContent>
    </Modal>
  )
}
