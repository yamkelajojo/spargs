import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, afterEach } from 'vitest'
import { SpargsBrandProvider, useSpargsBrand } from '../SpargsBrandProvider'

function Probe() {
  const { state, previousState, setState, gate } = useSpargsBrand()
  return (
    <div>
      <span data-testid="state">{state}</span>
      <span data-testid="previous">{previousState}</span>
      <span data-testid="motion">{String(gate.allowLogoMotion)}</span>
      <span data-testid="lowEnd">{String(gate.isLowEndDevice)}</span>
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

describe('SpargsBrandProvider low-end gate', () => {
  const original = Object.getOwnPropertyDescriptor(Navigator.prototype, 'hardwareConcurrency')

  function setCapabilities(cores: number | undefined, memory: number | undefined) {
    Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', {
      configurable: true,
      value: cores,
    })
    Object.defineProperty(Navigator.prototype, 'deviceMemory', {
      configurable: true,
      value: memory,
    })
  }

  afterEach(() => {
    if (original) Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', original)
    Reflect.deleteProperty(Navigator.prototype, 'deviceMemory')
  })

  it('is low-end when deviceMemory is small even with many cores', async () => {
    setCapabilities(8, 2)
    render(
      <SpargsBrandProvider>
        <Probe />
      </SpargsBrandProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('lowEnd').textContent).toBe('true'))
    expect(screen.getByTestId('motion').textContent).toBe('false')
  })

  it('is low-end when hardwareConcurrency is small', async () => {
    setCapabilities(4, 8)
    render(
      <SpargsBrandProvider>
        <Probe />
      </SpargsBrandProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('lowEnd').textContent).toBe('true'))
    expect(screen.getByTestId('motion').textContent).toBe('false')
  })

  it('allows logo motion on a capable machine', async () => {
    setCapabilities(8, 8)
    render(
      <SpargsBrandProvider>
        <Probe />
      </SpargsBrandProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('lowEnd').textContent).toBe('false'))
    expect(screen.getByTestId('motion').textContent).toBe('true')
  })
})
