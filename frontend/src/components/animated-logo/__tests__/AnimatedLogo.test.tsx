import { render, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import React from 'react'
import { AnimatedLogo } from '../AnimatedLogo'
import { ANIMATION_VERSIONS } from '../animationPresets'

const { animateMock, reducedMotionMock } = vi.hoisted(() => {
  const animateMock = vi.fn((..._args: unknown[]) => ({ stop: vi.fn() }))
  const reducedMotionMock = vi.fn(() => false)
  return { animateMock, reducedMotionMock }
})

vi.mock('motion/react', () => ({
  useReducedMotion: reducedMotionMock,
  animate: animateMock,
}))

interface AnimateOptions {
  duration: number
  repeat: number
  onUpdate: (value: number) => void
}

function lastCall() {
  const calls = animateMock.mock.calls
  const call = calls[calls.length - 1]
  return {
    from: call[0] as number,
    to: call[1] as number,
    options: call[2] as AnimateOptions,
  }
}

function glyphs(container: HTMLElement) {
  return [...container.querySelectorAll('span.will-change-transform')] as HTMLElement[]
}

beforeEach(() => {
  animateMock.mockClear()
  reducedMotionMock.mockReturnValue(false)
})

describe('AnimatedLogo', () => {
  it('plays botanical-bloom from 0 to 1 over its 2.8s duration', () => {
    render(<AnimatedLogo animationVersion="botanical-bloom" />)
    expect(animateMock).toHaveBeenCalled()
    const { from, to, options } = lastCall()
    expect(from).toBe(0)
    expect(to).toBe(1)
    expect(options.duration).toBeCloseTo(2.8, 3)
    expect(options.repeat).toBe(0)
  })

  it('uses the duration of the requested version', () => {
    render(<AnimatedLogo animationVersion="orbital-pulse" />)
    expect(lastCall().options.duration).toBeCloseTo(3.6, 3)
  })

  it('loops forever when loop is set', () => {
    render(<AnimatedLogo loop />)
    expect(lastCall().options.repeat).toBe(Infinity)
  })

  it('skips the choreography entirely under reduced motion', () => {
    reducedMotionMock.mockReturnValue(true)
    const { container } = render(<AnimatedLogo />)
    expect(animateMock).not.toHaveBeenCalled()
    expect(glyphs(container).length).toBeGreaterThan(0)
    expect(glyphs(container).every((glyph) => glyph.style.opacity === '1')).toBe(true)
  })

  it('drives the lockup reveal from the progress value', () => {
    const { container } = render(<AnimatedLogo animationVersion="botanical-bloom" />)
    const { options } = lastCall()

    act(() => options.onUpdate(0))
    expect(glyphs(container).every((glyph) => glyph.style.opacity === '0')).toBe(true)

    act(() => options.onUpdate(1))
    expect(glyphs(container).every((glyph) => glyph.style.opacity === '1')).toBe(true)
  })

  it('renders every animation version without crashing', () => {
    for (const version of ANIMATION_VERSIONS) {
      const { getByRole, unmount } = render(<AnimatedLogo animationVersion={version.id} />)
      expect(getByRole('img', { name: 'Canna Collective' })).toBeTruthy()
      unmount()
    }
  })

  it('stops the playback controls on unmount', () => {
    const stop = vi.fn()
    animateMock.mockReturnValueOnce({ stop })
    const { unmount } = render(<AnimatedLogo />)
    unmount()
    expect(stop).toHaveBeenCalled()
  })
})
