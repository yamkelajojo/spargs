'use client'

import { Suspense, useEffect, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PageHeader from '@/components/admin/PageHeader'
import Select from '@/components/ui/select'
import DatePicker from '@/components/ui/date-picker'
import { RefreshCw, Filter, X } from '@/components/icons'
import { SpargsIcon } from '@/icons/spargs'
import { AnalyticsSections } from '@/components/analytics/sections'
import { useAnalyticsOverview, useStores, useCategories } from '@/lib/query'
import { useAuthStore } from '@/stores/auth-store'
import { downloadAnalyticsWorkbook } from '@/lib/analytics-export'
import { formatDateTime } from '@/lib/dates'

type Period = 'today' | 'yesterday' | '7d' | '30d' | '90d' | 'month' | 'last_month' | 'ytd' | 'custom'
type Compare = 'previous' | 'year' | 'none'

/** One period button in the compact dropdown — presets only, no maths in the UI. */
const PERIODS: Array<{ value: Period; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'ytd', label: 'This year so far' },
  { value: 'custom', label: 'Custom range…' },
]

const COMPARES: Array<{ value: Compare; label: string }> = [
  { value: 'previous', label: 'Previous period' },
  { value: 'year', label: 'Same time last year' },
  { value: 'none', label: 'No comparison' },
]

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function isoOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function daysAgoIso(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return isoOf(date)
}

function todayIso(): string {
  return isoOf(new Date())
}

/** "1 Dec – 30 Dec 2026" from two YYYY-MM-DD dates. */
function formatRange(startIso?: string, endIso?: string): string {
  if (!startIso || !endIso) return ''
  const [sy, sm, sd] = startIso.split('-').map(Number)
  const [ey, em, ed] = endIso.split('-').map(Number)
  if (!sy || !ey) return ''
  const start = `${sd} ${MONTH_SHORT[sm - 1]}`
  const end = `${ed} ${MONTH_SHORT[em - 1]} ${ey}`
  return sy === ey ? `${start} – ${end}` : `${start} ${sy} – ${end}`
}

function AnalyticsPageInner() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // The URL is the state: a shared link reproduces the exact view, and the
  // back button walks through the windows the manager actually looked at.
  const period = (searchParams.get('period') ?? '30d') as Period
  const start = searchParams.get('start') ?? ''
  const end = searchParams.get('end') ?? ''
  const compare = (searchParams.get('compare') ?? 'previous') as Compare
  const categoryId = searchParams.get('category') ?? ''

  const setParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === '') next.delete(key)
      else next.set(key, value)
    }
    const query = next.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  const { user } = useAuthStore()
  const { data: stores = [] } = useStores()
  const { data: categories = [] } = useCategories()
  const [storeIdInput, setStoreIdInput] = useState('')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (user?.role === 'developer' && !storeIdInput && stores.length > 0) {
      const firstId = (stores[0] as { id?: number })?.id
      if (firstId != null) setStoreIdInput(String(firstId))
    }
  }, [user?.role, storeIdInput, stores])

  const activeStoreId = user?.role === 'developer' ? (storeIdInput ? Number(storeIdInput) : undefined) : undefined
  const canQuery = user?.role !== 'developer' || activeStoreId != null

  const filters = {
    period,
    start: period === 'custom' ? start : '',
    end: period === 'custom' ? end : '',
    compare,
    category_id: categoryId ? Number(categoryId) : null,
  }

  const { data, isLoading, isFetching, error, refetch, dataUpdatedAt } = useAnalyticsOverview(
    filters,
    activeStoreId,
    canQuery,
  )

  const meta = data?.meta
  const rangeLabel = meta ? formatRange(meta.start, meta.end) : ''
  const granularity = meta?.granularity ?? 'day'
  const activeCompare = meta?.compare ?? compare
  const activeCategoryName = categories.find((category) => String(category.id) === categoryId)?.name ?? ''

  const storeName =
    stores.find((store) => store.id === activeStoreId)?.name ?? user?.store?.name ?? 'Spargs'

  const handleExport = async () => {
    if (!data) return
    setExporting(true)
    try {
      await downloadAnalyticsWorkbook(data, {
        storeName,
        period: rangeLabel || PERIODS.find((option) => option.value === period)?.label || period,
        generatedAt: new Date(),
        compare: activeCompare,
        categoryName: activeCategoryName || undefined,
      })
    } finally {
      setExporting(false)
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-8">
      <PageHeader
        title="Analytics"
        icon={<SpargsIcon name="analytics" size={28} treatment="accent" />}
        subtitle="Store performance for the selected period."
      />

      {/* Control bar: one period, one comparison, one category filter. */}
      <div className="sticky top-0 z-30 -mx-4 mb-6 border-b border-border bg-surface/90 px-4 pb-2 pt-2 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <Select
            ariaLabel="Period"
            value={period}
            onChange={(value) => {
              if (value === 'custom') {
                setParams({ period: 'custom', start: start || daysAgoIso(29), end: end || todayIso() })
              } else {
                setParams({ period: value, start: null, end: null })
              }
            }}
            options={PERIODS}
            size="sm"
            className="w-40"
          />

          {period === 'custom' && (
            <div className="flex items-center gap-2">
              <DatePicker
                value={start || daysAgoIso(29)}
                onChange={(value) => setParams({ start: value })}
                rangeStart={start || daysAgoIso(29)}
                rangeEnd={end || todayIso()}
                maxDate={end || todayIso()}
                ariaLabel="Start date"
                clearable={false}
                className="w-36"
              />
              <span className="text-xs text-slate-400">to</span>
              <DatePicker
                value={end || todayIso()}
                onChange={(value) => setParams({ end: value })}
                rangeStart={start || daysAgoIso(29)}
                rangeEnd={end || todayIso()}
                minDate={start || daysAgoIso(29)}
                ariaLabel="End date"
                clearable={false}
                className="w-36"
              />
            </div>
          )}

          <Select
            ariaLabel="Compare against"
            value={compare}
            onChange={(value) => setParams({ compare: value })}
            options={COMPARES}
            size="sm"
            className="w-44"
          />

          <Select
            ariaLabel="Filter by product category"
            value={categoryId}
            onChange={(value) => setParams({ category: value })}
            options={[
              { value: '', label: 'All products' },
              ...categories.map((category) => ({ value: String(category.id), label: category.name })),
            ]}
            placeholder="All products"
            icon={<Filter size={13} />}
            size="sm"
            className="w-48"
          />

          {categoryId !== '' && (
            <button
              type="button"
              onClick={() => setParams({ category: null })}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-white px-2 py-1.5 text-[11px] font-medium text-slate-500 transition-colors hover:text-foreground"
            >
              <X size={11} />
              Clear filter
            </button>
          )}

          {user?.role === 'developer' && (
            <Select
              ariaLabel="Pick a store"
              value={storeIdInput}
              onChange={setStoreIdInput}
              options={[
                { value: '', label: 'Select a store…' },
                ...stores.map((store) => ({
                  value: String((store as { id: number }).id),
                  label: (store as { name: string }).name,
                })),
              ]}
              placeholder="Select a store…"
              size="sm"
              className="w-44"
            />
          )}

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-[11px] text-slate-400 sm:inline">
              {dataUpdatedAt ? `Updated ${formatDateTime(new Date(dataUpdatedAt))}` : 'Not loaded yet'}
            </span>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={!canQuery || isFetching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-foreground disabled:opacity-50"
            >
              <RefreshCw size={13} className={isFetching ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleExport()}
              disabled={!data || exporting}
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-dark disabled:opacity-50"
            >
              {exporting ? 'Preparing…' : 'Export'}
            </button>
          </div>
        </div>
      </div>

      {!canQuery ? (
        <p className="rounded-card border border-border bg-white px-5 py-6 text-sm text-slate-500">
          Pick a store above to load its analytics.
        </p>
      ) : (
        <AnalyticsSections
          data={data}
          loading={isLoading}
          error={error}
          compare={activeCompare}
          granularity={granularity}
          rangeLabel={rangeLabel}
          categoryName={activeCategoryName}
        />
      )}
    </main>
  )
}

export default function AdminAnalyticsPage() {
  return (
    <Suspense fallback={null}>
      <AnalyticsPageInner />
    </Suspense>
  )
}
