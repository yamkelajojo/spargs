import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import MetricsHud from '../MetricsHud'

const loaded = {
  active_riders: 2,
  total_riders: 2,
  orders_this_hour: 3,
  pending_orders: 1,
  active_deliveries: 4,
  delivered_today: 5,
}

describe('MetricsHud', () => {
  it('says the metrics are unavailable instead of showing five fake zeros', () => {
    render(<MetricsHud metrics={null} loading={false} error />)

    expect(screen.getByText(/Unavailable right now/)).toBeInTheDocument()
    // A failed request must not masquerade as real zero counts.
    expect(screen.queryByText('of 2')).not.toBeInTheDocument()
    expect(screen.queryByText('awaiting dispatch')).not.toBeInTheDocument()
  })

  it('renders the real figures when metrics load', () => {
    render(<MetricsHud metrics={loaded} loading={false} />)

    expect(screen.getByText('of 2')).toBeInTheDocument()
    expect(screen.getByText('awaiting dispatch')).toBeInTheDocument()
  })
})
