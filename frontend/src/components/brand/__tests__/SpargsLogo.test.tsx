import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { SpargsLogo } from '../SpargsLogo'
import { SpargsBrandProvider } from '../SpargsBrandProvider'

function renderLogo(props: React.ComponentProps<typeof SpargsLogo>) {
  return render(
    <SpargsBrandProvider>
      <SpargsLogo {...props} />
    </SpargsBrandProvider>,
  )
}

describe('SpargsLogo', () => {
  it('exposes an accessible Spargs image', () => {
    renderLogo({ variant: 'horizontal-lockup' })
    expect(screen.getByRole('img', { name: 'Spargs' })).toBeTruthy()
  })

  it('uses the shared Inter face and lighter weights for its lettering', () => {
    const { container } = renderLogo({ variant: 'sub-brand-lockup', subBrand: 'Groceries' })
    const lettering = container.querySelectorAll('svg text')

    expect(lettering).toHaveLength(2)
    expect([...lettering].map((text) => text.getAttribute('font-family'))).toEqual([
      'var(--font-inter), sans-serif',
      'var(--font-inter), sans-serif',
    ])
    expect([...lettering].map((text) => text.getAttribute('font-weight'))).toEqual(['700', '500'])
  })

  it('hides decorative marks from assistive technology', () => {
    const { container } = renderLogo({ decorative: true })
    expect(container.querySelector('[aria-hidden="true"]')).toBeTruthy()
    expect(container.querySelector('[role="img"]')).toBeNull()
  })

  it('reflects the selected retail state', () => {
    const { container } = renderLogo({ state: 'nxiba' })
    expect(container.querySelector('[data-brand-state="nxiba"]')).toBeTruthy()
    expect(container.querySelector('svg path')).toBeTruthy()
  })

  it('reports whether logo motion is actually allowed', () => {
    const { container } = renderLogo({ state: 'idle' })
    const animated = container.querySelector('[data-animated]')?.getAttribute('data-animated')
    expect(['true', 'false']).toContain(animated)
  })

  it('fades the bars to the state target opacity', () => {
    const { container } = renderLogo({ state: 'fuel' })
    const bars = container.querySelectorAll('[data-spargs-bar]')
    expect(bars.length).toBe(6)
    expect(bars[0].getAttribute('opacity')).toBe('0.2')
  })

  it('hides the bars entirely for the express state', () => {
    const { container } = renderLogo({ state: 'express' })
    expect(container.querySelectorAll('[data-spargs-bar]').length).toBe(0)
  })
})
