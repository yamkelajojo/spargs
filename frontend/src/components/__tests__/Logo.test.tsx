import { render } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { Logo } from '../Logo'

// Freeze the mark in its settled state: these tests cover the public Logo
// interface and markup, not the choreography (see AnimatedLogo.test.tsx).
vi.mock('motion/react', () => ({
  useReducedMotion: () => true,
  animate: () => ({ stop: () => {} }),
}))

describe('Logo', () => {
  it('renders an accessible mark labelled "Canna Collective"', () => {
    const { getByRole } = render(<Logo variant="lockup" size={40} tone="dark" />)
    expect(getByRole('img', { name: 'Canna Collective' })).toBeTruthy()
  })

  it('renders the two-line CANNA / C✿LLECTIVE lockup', () => {
    const { container } = render(<Logo variant="lockup" size={40} tone="dark" />)
    const text = container.textContent || ''
    expect(text).toContain('CANNA')
    expect(text).toContain('LLECTIVE')
  })

  it('keeps the layout footprint anchored to the size prop', () => {
    const { getByRole } = render(<Logo variant="lockup" size={40} tone="dark" />)
    const mark = getByRole('img', { name: 'Canna Collective' }) as HTMLElement
    expect(mark.style.height).toBe('40px')
    expect(mark.style.width).toBe(`${Math.round(40 * 4.4)}px`)
  })

  it('draws the eight-lobed rosette flower as vector arcs', () => {
    const { container } = render(<Logo variant="lockup" size={40} tone="dark" />)
    const paths = [...container.querySelectorAll('svg path')]
    expect(paths.length).toBeGreaterThan(0)
    expect(paths.some((path) => (path.getAttribute('d') || '').includes('A '))).toBe(true)
  })

  it('server-renders the settled lockup (no empty first frame)', () => {
    const html = renderToString(
      React.createElement(Logo, { variant: 'lockup', size: 26, tone: 'dark' })
    )
    // Each glyph is its own span, so compare the flattened text content.
    const text = html.replace(/<[^>]*>/g, '')
    expect(text).toContain('CANNA')
    expect(text).toContain('LLECTIVE')
    expect(html).toContain('aria-label="Canna Collective"')
  })
})
