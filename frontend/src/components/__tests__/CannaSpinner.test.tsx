import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { CannaSpinner } from '../CannaSpinner'

describe('CannaSpinner', () => {
  it('exposes a progressbar with the supplied label', () => {
    render(<CannaSpinner size={40} label="Loading orders" />)
    const spinner = screen.getByRole('progressbar', { name: 'Loading orders' })
    expect(spinner).toBeTruthy()
    expect(spinner.style.width).toBe('40px')
  })

  it('is hidden from assistive tech when used decoratively', () => {
    const { container } = render(<CannaSpinner decorative />)
    expect(container.querySelector('[role="progressbar"]')).toBeNull()
    expect(container.querySelector('.cc-spinner')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
  })
})
