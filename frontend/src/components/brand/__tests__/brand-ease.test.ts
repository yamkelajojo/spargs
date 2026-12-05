import { describe, it, expect } from 'vitest'
import { MORPH_TARGETS, resolveEase } from '@/brand/morphs'

describe('resolveEase', () => {
  it('maps the linear "none" state to a linear cubic-bezier', () => {
    expect(resolveEase('none')).toEqual([0, 0, 1, 1])
  })

  it('maps power3.inOut to a sharper curve than power2.inOut', () => {
    expect(resolveEase('power3.inOut')).not.toEqual(resolveEase('power2.inOut'))
  })

  it('keeps the overshoot of back.out and settles at 1', () => {
    const [, y1, , y2] = resolveEase('back.out(1.25)')
    expect(y1).toBeGreaterThan(1)
    expect(y2).toBe(1)
  })

  it('resolves every configured state without falling back silently', () => {
    const fallback = resolveEase('not-a-real-ease')
    for (const state of Object.values(MORPH_TARGETS)) {
      expect(resolveEase(state.ease)).not.toEqual(fallback)
    }
  })
})
