import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AgeGate } from '../AgeGate'
import { BRAND } from '@/lib/brand'

describe('AgeGate', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
  })

  it('blocks an unverified visitor and persists an adult confirmation', () => {
    render(<AgeGate />)

    expect(screen.queryByRole('dialog')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /i am 18 or older/i }))

    expect(window.localStorage.getItem(BRAND.ageStorageKey)).toBe('true')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('does not re-open for a visitor who already confirmed', () => {
    window.localStorage.setItem(BRAND.ageStorageKey, 'true')

    render(<AgeGate />)

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('cannot be dismissed with Escape', () => {
    render(<AgeGate />)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('dialog')).not.toBeNull()
  })

  it('sends an under-18 visitor away without persisting a confirmation', () => {
    const onLeave = vi.fn()

    render(<AgeGate onLeave={onLeave} />)
    fireEvent.click(screen.getByRole('button', { name: /i am under 18/i }))

    expect(onLeave).toHaveBeenCalledTimes(1)
    expect(window.localStorage.getItem(BRAND.ageStorageKey)).toBeNull()
  })
})
