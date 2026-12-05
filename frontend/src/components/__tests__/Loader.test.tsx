import { render } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { Loader } from '../Loader'

/**
 * The loader is the Canna emblem spinning inside a bronze orbit. It must keep
 * the surface-aware ink from the old wordmark loader (forest on paper, paper on
 * forest) and announce its state exactly once.
 */

describe('Loader', () => {
  it('renders the emblem and the orbit ring', () => {
    const { container } = render(<Loader />)
    expect(container.querySelector('.cc-spinner__orbit')).toBeTruthy()
    expect(container.querySelector('.cc-spinner__mark')).toBeTruthy()
    expect(container.querySelectorAll('svg')).toHaveLength(2)
    expect(
      container.querySelector('.cc-spinner__mark path')?.getAttribute('d'),
    ).toContain('A 9.4 9.4')
  })

  it('announces loading once through the wrapper status region', () => {
    const { container } = render(<Loader label="Opening the collective" />)
    const status = container.querySelector('[role="status"]')
    expect(status).toBeTruthy()
    expect(status!.textContent).toContain('Opening the collective')
    // The spinner itself is decorative so AT does not hear two announcements.
    expect(container.querySelector('[role="progressbar"]')).toBeNull()
  })

  it('paints the emblem in forest ink on paper surfaces', () => {
    const { container } = render(<Loader />)
    const mark = container.querySelector('.cc-spinner__mark path')
    expect(mark!.getAttribute('fill')).toBe('#254B3B')
  })

  it('paints the emblem in paper ink on forest surfaces', () => {
    const { container } = render(<Loader tone="light" />)
    const mark = container.querySelector('.cc-spinner__mark path')
    expect(mark!.getAttribute('fill')).toBe('#F6F2E9')
  })
})
