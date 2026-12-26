'use client'

import { useEffect, useState } from 'react'
import PageHeader from '@/components/admin/PageHeader'
import Select from '@/components/ui/select'
import { RefreshCw } from '@/components/icons'
import { SpargsIcon } from '@/icons/spargs'
import { AnalyticsSections } from '@/components/analytics/sections'
import { useAnalyticsOverview, useStores } from '@/lib/query'
import { useAuthStore } from '@/stores/auth-store'
import { downloadAnalyticsWorkbook } from '@/lib/analytics-export'
import { formatDateTime } from '@/lib/dates'

type Period = '7d' | '30d' | '90d'

const PERIODS: Array<{ value: Period; label: string }> = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
]

export default function AdminAnalyticsPage() {
  const [period, setPeriod] = useState<Period>('30d')
  const { user } = useAuthStore()
  const { data: stores = [] } = useStores()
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

  const { data, isLoading, isFetching, error, refetch, dataUpdatedAt } = useAnalyticsOverview(
    period,
    activeStoreId,
    canQuery,
  )

  const storeName =
    stores.find((store) => store.id === activeStoreId)?.name ?? user?.store?.name ?? 'Spargs'

  const handleExport = async () => {
    if (!data) return
    setExporting(true)
    try {
      await downloadAnalyticsWorkbook(data, { storeName, period, generatedAt: new Date() })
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

      {/* Control bar: stays reachable while the story scrolls. */}
      <div className="sticky top-0 z-30 -mx-4 mb-6 border-b border-border bg-surface/90 px-4 pb-2 pt-2 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-border bg-white p-0.5" role="group" aria-label="Period">
            {PERIODS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={period === option.value}
                onClick={() => setPeriod(option.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  period === option.value ? 'bg-primary text-white' : 'text-slate-500 hover:text-foreground'
                }`}
              >
                {option.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPeriod('7d')}
              className="rounded-md px-3 py-1.5 text-xs font-medium transition-colors ml-2 ${
                period === '7d' ? 'bg-primary text-white' : 'text-slate-500 hover:text-foreground'
              }">
                7d
              </button>
            <button
              type="button"
              onClick={() => setPeriod('30d')}
              className="rounded-md px-3 py-1.5 text-xs font-medium transition-colors ml-2 ${
                period === '30d' ? 'bg-primary text-white' : 'text-slate-500 hover:text-foreground'
              }">
                30d
              </button>
            <button
              type="button"
              onClick={() => setPeriod('90d')}
              className="rounded-md px-3 py-1.5 text-xs font-medium transition-colors ml-2 ${
                period === '90d' ? 'bg-primary text-white' : 'text-slate-500 hover:text-foreground'
              }">
                90d
              </button>
          </div>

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
        <AnalyticsSections data={data} loading={isLoading} error={error} />
      )}
    </main>
  )
}
