import { describe, expect, it } from 'vitest'
import { analyticsSheets } from '../analytics-export'
import type { AnalyticsOverview } from '@/types'

const overview: AnalyticsOverview = {
  kpis: { revenue: 250, revenue_previous: 200, revenue_delta_pct: 25, orders: 2, units: 3 },
  order_mix: {
    fulfilment: { delivery: 1, pickup: 1 },
    payment: { card: 1, ozow: 0, payfast: 0, cash: 1 },
    customer: { new: 1, returning: 1 },
  },
  cancellations: {
    count: 1,
    rate_pct: 33.3,
    lost_revenue: 40,
    reasons: [{ reason: 'Customer requested cancellation', count: 1, lost_revenue: 40 }],
  },
  delivery: { delivered_count: 2, avg_minutes: 30, p50_minutes: 28, p90_minutes: 39, on_time_pct: 50, late_orders: 1 },
  fleet: [{ rider_id: 7, name: 'Thabo Rider', available: true, deliveries: 2, distance_km: 12.4 }],
  search: [{ query: 'rice', count: 3 }],
  search_zero: [{ query: 'dragonfruit', count: 1 }],
  top_products: [{ id: 1, name: 'Fresh Bread', revenue: 100, units: 2, orders: 1, share: 40 }],
  categories: [{ id: 1, name: 'Bakery', revenue: 140, share: 56, delta_pct: 180 }],
  timeseries: [{ date: '2026-12-19', revenue: 100, units: 1, orders: 1, revenue_previous: 50 }],
}

const sheets = analyticsSheets(overview, {
  storeName: 'Spargs Kokstad',
  period: '30d',
  generatedAt: new Date('2026-12-21T10:00:00Z'),
})

const sheet = (name: string) => sheets.find((entry) => entry.name === name)!

describe('analyticsSheets', () => {
  it('writes one sheet per section in reading order', () => {
    expect(sheets.map((entry) => entry.name)).toEqual([
      'Summary',
      'Sales over time',
      'Top products',
      'Categories',
      'Order mix',
      'Delivery promise',
      'Delivery fleet',
      'Cancellations',
      'Search terms',
      'Zero-result searches',
    ])
  })

  it('summarises the headline numbers with a derived average basket', () => {
    const summary = sheet('Summary').rows
    // R 250 over 2 orders = R 125 each.
    expect(summary).toContainEqual(['Average basket (R)', 125])
    expect(summary).toContainEqual(['Revenue change (%)', 25])
    expect(summary).toContainEqual(['Orders', 2])
  })

  it('transposes order mix into dimension rows', () => {
    expect(sheet('Order mix').rows).toContainEqual(['Payment', 'Cash on delivery', 1])
    expect(sheet('Order mix').rows).toContainEqual(['Customer', 'Returning', 1])
  })

  it('closes the cancellations sheet with the totals', () => {
    const rows = sheet('Cancellations').rows
    expect(rows).toContainEqual(['Customer requested cancellation', 1, 40])
    expect(rows).toContainEqual(['Total', 1, 40])
  })

  it('keeps the fleet and search rows faithful to the payload', () => {
    expect(sheet('Delivery fleet').rows).toContainEqual(['Thabo Rider', 'yes', 2, 12.4])
    expect(sheet('Search terms').rows).toContainEqual(['rice', 3])
    expect(sheet('Zero-result searches').rows).toContainEqual(['dragonfruit', 1])
  })
})
