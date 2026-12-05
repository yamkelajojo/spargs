import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { SpargsLogo } from '../SpargsLogo'

describe('SpargsLogo', () => {
  it('exposes an accessible Spargs image', () => {
    render(<SpargsLogo variant="horizontal-lockup" />)
    expect(screen.getByRole('img', { name: 'Spargs' })).toBeTruthy()
  })

  it('hides decorative marks from assistive technology', () => {
    const { container } = render(<SpargsLogo decorative />)
    expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy()
    expect(container.querySelector('[role="img"]')).toBeNull()
  })

  it('reflects the selected retail state', () => {
    const { container } = render(<SpargsLogo state="nxiba" />)
    expect(container.querySelector('[data-brand-state="nxiba"]')).toBeTruthy()
    expect(container.querySelector('svg path')).toBeTruthy()
  })
})
