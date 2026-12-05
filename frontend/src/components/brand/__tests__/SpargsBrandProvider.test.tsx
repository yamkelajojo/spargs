import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { SpargsBrandProvider, useSpargsBrand } from '../SpargsBrandProvider'

function Probe() {
  const { state, previousState, setState, gate } = useSpargsBrand()
  return (
    <div>
      <span data-testid="state">{state}</span>
      <span data-testid="previous">{previousState}</span>
      <span data-testid="motion">{String(gate.allowLogoMotion)}</span>
      <button onClick={() => setState('fuel')}>switch</button>
    </div>
  )
}

describe('SpargsBrandProvider', () => {
  it('starts idle and tracks the previous state on change', () => {
    render(
      <SpargsBrandProvider>
        <Probe />
      </SpargsBrandProvider>,
    )

    expect(screen.getByTestId('state').textContent).toBe('idle')

    fireEvent.click(screen.getByText('switch'))

    expect(screen.getByTestId('state').textContent).toBe('fuel')
    expect(screen.getByTestId('previous').textContent).toBe('idle')
  })

  it('exposes a boolean motion gate', () => {
    render(
      <SpargsBrandProvider>
        <Probe />
      </SpargsBrandProvider>,
    )
    expect(typeof screen.getByTestId('motion').textContent).toBe('string')
    expect(['true', 'false']).toContain(screen.getByTestId('motion').textContent)
  })
})
