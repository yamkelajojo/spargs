'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { AnalyticsOverview } from '@/types'
import { formatAmount, formatZar } from '@/lib/money'
import { compactCount } from './chart-utils'
import { CHART } from './palette'
import AreaTrend from './AreaTrend'
import BulletGauge from './BulletGauge'
import DeltaChip from './DeltaChip'
import DonutShare from './DonutShare'
import RankedBars from './RankedBars'
import SectionCard from './SectionCard'
import SegmentedBar from './SegmentedBar'

type Mode = 'revenue' | 'units'

function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-border bg-white p-0.5" role="group" aria-label="Measure">
      {(['revenue', 'units'] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={mode === option}
          onClick={() => onChange(option)}
          className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
            mode === option ? 'bg-primary text-white' : 'text-slate-500 hover:text-foreground'
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <dt className="text-[11px] font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
        {value}
        {hint && <span className="ml-1 text-[11px] font-normal text-slate-400">{hint}</span>}
      </dd>
    </div>
  )
}

interface AnalyticsSectionsProps {
  data?: AnalyticsOverview
  loading: boolean
  error: unknown
  /** What the deltas are measured against; 'none' hides every comparison. */
  compare?: 'previous' | 'year' | 'none'
  /** Bucket size the backend chose (daily up to a month, weekly beyond). */
  granularity?: 'day' | 'week'
  /** The window actually loaded, e.g. "1 Dec – 30 Dec 2026". */
  rangeLabel?: string
  /** Active single-category filter, when one is on. */
  categoryName?: string
}

const compareSuffix = (compare: 'previous' | 'year' | 'none') =>
  compare === 'year' ? 'vs last year' : 'vs previous'

/**
 * The nine analytics sections as a desktop-first bento: money leads across the
 * top, the trend takes the largest tile beside the product ranking, the three
 * order dimensions share a row, failures and search pair up, and the fleet
 * table closes as a wide band. Inner layouts use container queries so they
 * stack when a tile is narrow instead of trusting the viewport.
 */
export function AnalyticsSections({
  data,
  loading,
  error,
  compare = 'previous',
  granularity = 'day',
  rangeLabel = '',
  categoryName = '',
}: AnalyticsSectionsProps) {
  const [salesMode, setSalesMode] = useState<Mode>('revenue')
  const [productMode, setProductMode] = useState<Mode>('revenue')
  const showComparison = compare !== 'none'
  const bucketWord = granularity === 'week' ? 'Weekly' : 'Daily'

  const kpis = data?.kpis
  const avgBasket = kpis && kpis.orders > 0 ? kpis.revenue / kpis.orders : 0
  const customers = data ? data.order_mix.customer.new + data.order_mix.customer.returning : 0
  const maxUnits = data ? Math.max(...data.top_products.map((product) => product.units), 1) : 1

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
      {/* 1. Overview band: the period in one line, then the supporting figures. */}
      <section id="overview" aria-labelledby="overview-title" className="scroll-mt-32 md:col-span-2 xl:col-span-12">
        <div className="flex h-full flex-col rounded-card border border-border bg-white px-5 py-5 sm:px-6">
          <h2 id="overview-title" className="sr-only">
            Overview
          </h2>
          {loading ? (
            <div className="space-y-3" aria-hidden="true">
              <div className="h-9 w-56 rounded bg-powder" />
              <div className="h-4 w-80 rounded bg-powder/70" />
            </div>
          ) : error || !kpis ? (
            <p className="text-sm text-error">
              {error ? 'The overview could not load. Check the connection and press Refresh.' : 'No analytics for this store yet.'}
            </p>
          ) : (
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
              <div>
                <p className="font-display text-4xl font-bold tracking-tight text-foreground tabular-nums sm:text-[42px]">
                  {formatZar(kpis.revenue)}
                </p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span>Revenue{categoryName ? ` · ${categoryName}` : ''}</span>
                  {rangeLabel && <span className="text-slate-400">· {rangeLabel}</span>}
                  {showComparison && <DeltaChip value={kpis.revenue_delta_pct} suffix={compareSuffix(compare)} />}
                </p>
              </div>
              <dl className="grid grid-cols-2 gap-x-10 gap-y-3 sm:grid-cols-4">
                <Stat label="Orders" value={String(kpis.orders)} />
                <Stat label="Units sold" value={String(kpis.units)} />
                <Stat label="Average basket" value={formatZar(avgBasket)} />
                <Stat
                  label="Customers"
                  value={String(customers)}
                  hint={`${data?.order_mix.customer.new ?? 0} new · ${data?.order_mix.customer.returning ?? 0} returning`}
                />
              </dl>
            </div>
          )}
        </div>
      </section>

      {/* 2. Sales over time */}
      <SectionCard
        id="sales"
        className="md:col-span-2 xl:col-span-8"
        title="Sales over time"
        description={
          showComparison
            ? `${bucketWord} revenue or units. The dashed line is ${
                compare === 'year' ? 'the same days last year' : 'the previous period'
              }.`
            : `${bucketWord} revenue or units for the selected window.`
        }
        loading={loading}
        error={error}
        isEmpty={!data?.timeseries.some((point) => point.revenue > 0 || point.units > 0)}
        emptyMessage="No sales recorded in this period."
        action={<ModeToggle mode={salesMode} onChange={setSalesMode} />}
      >
        {data && (
          <AreaTrend
            height={340}
            points={data.timeseries.map((point) => ({
              date: point.date,
              value: salesMode === 'revenue' ? point.revenue : point.units,
              previous:
                showComparison && salesMode === 'revenue' ? point.revenue_previous : undefined,
            }))}
            color={salesMode === 'revenue' ? CHART.primary : CHART.orange}
            format={salesMode === 'revenue' ? formatZar : (value) => `${value} units`}
            formatTick={salesMode === 'revenue' ? undefined : compactCount}
            ariaLabel={`Daily ${salesMode} for the selected period`}
          />
        )}
      </SectionCard>

      {/* 3. Top products */}
      <SectionCard
        id="products"
        className="xl:col-span-4"
        title="Top products"
        description="Best-performing styles in the catalogue for this period — every size of one garment counts as a single row."
        loading={loading}
        error={error}
        isEmpty={!data?.top_products.length}
        action={<ModeToggle mode={productMode} onChange={setProductMode} />}
      >
        {data && (
          <RankedBars
            color={CHART.orange}
            /* Six rows keep the tile a tile; the full ranking is in the export. */
            rows={data.top_products.slice(0, 6).map((product) => ({
              key: product.id,
              label: product.name,
              value: productMode === 'revenue' ? product.revenue : product.units,
              valueLabel: productMode === 'revenue' ? formatZar(product.revenue) : `${product.units} units`,
              secondary: `${product.orders} orders · ${product.share}%`,
              sharePct: productMode === 'revenue' ? product.share : (product.units / maxUnits) * 100,
            }))}
          />
        )}
      </SectionCard>

      {/* 4. Sales by category */}
      <SectionCard
        id="categories"
        className="xl:col-span-5"
        title="Sales by category"
        description={
          showComparison
            ? `Where the money comes from, and how each category moved against the ${
                compare === 'year' ? 'same days last year' : 'previous period'
              }.`
            : 'Where the money comes from in the selected window.'
        }
        loading={loading}
        error={error}
        isEmpty={!data?.categories.length}
      >
        {data && (
          <DonutShare
            centerLabel="product sales"
            formatValue={formatZar}
            slices={data.categories.map((category) => ({
              id: category.id,
              name: category.name,
              value: category.revenue,
              share: category.share,
              delta: category.delta_pct,
            }))}
          />
        )}
      </SectionCard>

      {/* 5. Search intelligence */}
      <SectionCard
        id="search"
        className="xl:col-span-7"
        title="What shoppers searched"
        description="Popular terms point at catalogue, stock and merchandising opportunities."
        loading={loading}
        error={error}
        isEmpty={!data?.search.length && !data?.search_zero.length}
        emptyMessage="No searches recorded in this period."
      >
        {data && (
          <>
            <div className="grid gap-6 @md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-xs font-semibold text-slate-600">Most searched</h3>
                <RankedBars
                  color={CHART.primary}
                  rows={data.search.map((term) => ({
                    key: term.query,
                    label: term.query,
                    value: term.count,
                    valueLabel: String(term.count),
                    sharePct: data.search.length ? (term.count / data.search[0].count) * 100 : 0,
                  }))}
                  emptyMessage="No searches recorded."
                />
              </div>
              <div>
                <h3 className="mb-2 text-xs font-semibold text-slate-600">Found nothing</h3>
                <RankedBars
                  color={CHART.warning}
                  showRank={false}
                  rows={data.search_zero.map((term) => ({
                    key: term.query,
                    label: term.query,
                    value: term.count,
                    valueLabel: `${term.count}×`,
                    secondary: 'no products',
                    sharePct: data.search_zero.length ? (term.count / data.search_zero[0].count) * 100 : 0,
                  }))}
                  emptyMessage="No zero-result searches in this period."
                />
              </div>
            </div>
            <p className="mt-4 border-t border-paleBlue/70 pt-3 text-[11px] leading-relaxed text-slate-400">
              Zero-result terms appear once the search client reports how many products a query found;
              older searches did not record that.
            </p>
          </>
        )}
      </SectionCard>

      {/* 6. Order mix */}
      <SectionCard
        id="orders"
        className="xl:col-span-4"
        title="Order mix"
        description="Who ordered, how they receive it and how they pay."
        loading={loading}
        error={error}
        isEmpty={!data || data.kpis.orders === 0}
      >
        {data && (
          <div className="grid gap-5 @lg:grid-cols-3">
            <SegmentedBar
              title="Fulfilment"
              segments={[
                { key: 'delivery', label: 'Delivery', value: data.order_mix.fulfilment.delivery, color: CHART.primary },
                { key: 'pickup', label: 'Pickup', value: data.order_mix.fulfilment.pickup, color: CHART.orange },
              ]}
            />
            <SegmentedBar
              title="Payment"
              segments={[
                { key: 'card', label: 'Card / Stripe', value: data.order_mix.payment.card, color: CHART.primary },
                { key: 'ozow', label: 'Ozow', value: data.order_mix.payment.ozow, color: CHART.orange },
                { key: 'payfast', label: 'PayFast', value: data.order_mix.payment.payfast, color: CHART.success },
                { key: 'cash', label: 'Cash on delivery', value: data.order_mix.payment.cash, color: CHART.mist },
              ]}
            />
            <SegmentedBar
              title="Customer"
              segments={[
                { key: 'new', label: 'New', value: data.order_mix.customer.new, color: CHART.orange },
                { key: 'returning', label: 'Returning', value: data.order_mix.customer.returning, color: CHART.primary },
              ]}
              footnote={`Average basket ${formatZar(avgBasket)}`}
            />
          </div>
        )}
      </SectionCard>

      {/* 7. Delivery promise */}
      <SectionCard
        id="delivery"
        className="xl:col-span-4"
        title="Delivery promise"
        description="Pickup-to-door minutes for delivered orders, against the promised time."
        loading={loading}
        error={error}
        isEmpty={data?.delivery.delivered_count === 0}
        emptyMessage="No delivered orders with a confirmation time in this period."
      >
        {data && (
          <div className="grid gap-6 @lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <BulletGauge pct={data.delivery.on_time_pct} label="delivered within the promised time" />
            <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
              <Stat label="Average" value={data.delivery.avg_minutes !== null ? `${data.delivery.avg_minutes} min` : '—'} />
              <Stat label="Median" value={data.delivery.p50_minutes !== null ? `${data.delivery.p50_minutes} min` : '—'} />
              <Stat label="p90" value={data.delivery.p90_minutes !== null ? `${data.delivery.p90_minutes} min` : '—'} />
              <Stat label="Late orders" value={String(data.delivery.late_orders)} />
              <Stat label="Delivered" value={String(data.delivery.delivered_count)} />
            </dl>
          </div>
        )}
      </SectionCard>

      {/* 8. Cancelled orders */}
      <SectionCard
        id="cancellations"
        className="xl:col-span-4"
        title="Cancelled orders"
        description="Orders that never became revenue, and why they ended."
        loading={loading}
        error={error}
        isEmpty={data?.cancellations.count === 0}
        emptyMessage="No orders were cancelled in this period."
      >
        {data && (
          <div className="grid gap-6 @lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <div>
              <p className="font-display text-3xl font-bold tracking-tight text-foreground tabular-nums">
                {data.cancellations.count}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {data.cancellations.rate_pct}% of orders ·{' '}
                <span className="font-medium text-warning">{formatZar(data.cancellations.lost_revenue)} lost</span>
              </p>
            </div>
            <RankedBars
              color={CHART.warning}
              showRank={false}
              rows={data.cancellations.reasons.map((reason) => ({
                key: reason.reason,
                label: reason.reason,
                value: reason.count,
                valueLabel: `${reason.count}×`,
                secondary: formatZar(reason.lost_revenue),
                sharePct:
                  data.cancellations.count > 0 ? (reason.count / data.cancellations.count) * 100 : 0,
              }))}
              emptyMessage="No reason was recorded on the activity log."
            />
          </div>
        )}
      </SectionCard>

      {/* 9. Delivery fleet: a table wants width, so it closes the page as a band. */}
      <SectionCard
        id="fleet"
        className="md:col-span-2 xl:col-span-12"
        title="Delivery fleet"
        description="Workload and real GPS distance per rider. Distance is the recorded trail, not an estimate."
        loading={loading}
        error={error}
        isEmpty={!data?.fleet.length}
        emptyMessage="No riders are attached to this store yet."
      >
        {data && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-paleBlue text-[11px] font-medium text-slate-500">
                  <th scope="col" className="pb-2 pr-4 font-medium">Rider</th>
                  <th scope="col" className="pb-2 pr-4 font-medium">Status</th>
                  <th scope="col" className="pb-2 pr-4 text-right font-medium">Deliveries</th>
                  <th scope="col" className="pb-2 text-right font-medium">Distance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-paleBlue/60">
                {[...data.fleet]
                  .sort((a, b) => b.deliveries - a.deliveries)
                  .map((rider) => (
                    <tr key={rider.rider_id} className="text-slate-600">
                      <td className="py-2.5 pr-4">
                        <Link href="/admin/riders" className="font-medium text-foreground hover:text-primary">
                          {rider.name}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-4">
                        <span className="inline-flex items-center gap-1.5 text-xs">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ background: rider.available ? CHART.success : '#94A3B8' }}
                          />
                          {rider.available ? 'Available' : 'Offline'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-right font-semibold text-foreground tabular-nums">{rider.deliveries}</td>
                      <td className="py-2.5 text-right tabular-nums">{rider.distance_km} km</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Footer line: one scale reminder, no decoration. */}
      {data && (
        <p className="pb-2 text-center text-[11px] text-slate-400 md:col-span-2 xl:col-span-12">
          Amounts in South African rand. Averages use {formatAmount(avgBasket)} per order across {data.kpis.orders} orders.
        </p>
      )}
    </div>
  )
}
