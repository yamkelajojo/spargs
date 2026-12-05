import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { SpargsLoadingIndicator } from '../SpargsLoadingIndicator'

describe('SpargsLoadingIndicator', () => {
  it('announces the supplied loading label', () => {
    render(<SpargsLoadingIndicator size={40} label="Loading orders" />)
    expect(screen.getByRole('progressbar', { name: 'Loading orders' }).style.width).toBe('40px')
  })

  it('can be decorative when a parent supplies the status', () => {
    const { container } = render(<SpargsLoadingIndicator decorative />)
    expect(container.querySelector('[role="progressbar"]')).toBeNull()
    expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy()
  })
})
