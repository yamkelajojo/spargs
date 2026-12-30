import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AnalyticsOverview } from '@/types'
import { AnalyticsSections } from '../sections'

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
  search_zero: [{ query: 'dragonfruit', count: 2 }],
  top_products: [{ id: 1, name: 'Fresh Bread', revenue: 100, units: 2, orders: 1, share: 40 }],
  categories: [{ id: 1, name: 'Bakery', revenue: 140, share: 56, delta_pct: 180 }],
  timeseries: [
    { date: '2026-12-19', revenue: 100, units: 1, orders: 1, revenue_previous: 50 },
    { date: '2026-12-20', revenue: 150, units: 2, orders: 1, revenue_previous: 60 },
  ],
}

const empty: AnalyticsOverview = {
  ...overview,
  kpis: { revenue: 0, revenue_previous: 0, revenue_delta_pct: null, orders: 0, units: 0 },
  order_mix: {
    fulfilment: { delivery: 0, pickup: 0 },
    payment: { card: 0, ozow: 0, payfast: 0, cash: 0 },
    customer: { new: 0, returning: 0 },
  },
  cancellations: { count: 0, rate_pct: 0, lost_revenue: 0, reasons: [] },
  delivery: { delivered_count: 0, avg_minutes: null, p50_minutes: null, p90_minutes: null, on_time_pct: null, late_orders: 0 },
  fleet: [],
  search: [],
  search_zero: [],
  top_products: [],
  categories: [],
  timeseries: [{ date: '2026-12-20', revenue: 0, units: 0, orders: 0, revenue_previous: 0 }],
}

describe('AnalyticsSections', () => {
  it('renders the period story from the real payload', () => {
    render(<AnalyticsSections data={overview} loading={false} error={null} />)

    expect(screen.getByText('R 250.00')).toBeInTheDocument()
    expect(screen.getByText('Fresh Bread')).toBeInTheDocument()
    expect(screen.getByText('Bakery')).toBeInTheDocument()
    expect(screen.getByText('Thabo Rider')).toBeInTheDocument()
    expect(screen.getByText('Customer requested cancellation')).toBeInTheDocument()
    expect(screen.getByText('rice')).toBeInTheDocument()
    expect(screen.getByText('dragonfruit')).toBeInTheDocument()
  })

  it('states emptiness instead of rendering a zero', () => {
    render(<AnalyticsSections data={empty} loading={false} error={null} />)

    expect(screen.getByText('No sales recorded in this period.')).toBeInTheDocument()
    expect(screen.getByText('No searches recorded in this period.')).toBeInTheDocument()
  })

  it('shows a retryable error per section without blanking the page', () => {
    render(<AnalyticsSections data={undefined} loading={false} error={new Error('boom')} />)

    expect(screen.getAllByText(/could not load/i).length).toBeGreaterThan(0)
  })
})
