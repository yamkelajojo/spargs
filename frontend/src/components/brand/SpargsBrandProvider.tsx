'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import type { BrandState } from '@/brand/morphs'

export interface BrandGate {
  prefersReducedMotion: boolean
  isLowEndDevice: boolean
  allowLogoMotion: boolean
  allowShimmer: boolean
}

export interface SpargsBrandValue {
  state: BrandState
  previousState: BrandState
  setState: (next: BrandState) => void
  gate: BrandGate
}

interface StatePair {
  state: BrandState
  previousState: BrandState
}

const DEFAULT_VALUE: SpargsBrandValue = {
  state: 'idle',
  previousState: 'idle',
  setState: () => {},
  gate: {
    prefersReducedMotion: false,
    isLowEndDevice: false,
    allowLogoMotion: false,
    allowShimmer: false,
  },
}

const SpargsBrandContext = createContext<SpargsBrandValue>(DEFAULT_VALUE)

function detectLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  const nav = navigator as Navigator & { hardwareConcurrency?: number; deviceMemory?: number }
  const cores = nav.hardwareConcurrency
  if (typeof cores === 'number' && cores > 0 && cores <= 4) return true
  const memory = nav.deviceMemory
  return typeof memory === 'number' && memory > 0 && memory <= 4
}

export function SpargsBrandProvider({ children, initialState = 'idle' }: { children: ReactNode; initialState?: BrandState }) {
  const reducedMotion = useReducedMotion()
  const [lowEnd, setLowEnd] = useState(false)
  const [pair, dispatch] = useReducer(
    (current: StatePair, next: BrandState): StatePair =>
      current.state === next ? current : { state: next, previousState: current.state },
    { state: initialState, previousState: initialState },
  )

  useEffect(() => {
    setLowEnd(detectLowEndDevice())
  }, [])

  const prefersReducedMotion = reducedMotion === true
  const gate = useMemo<BrandGate>(() => ({
    prefersReducedMotion,
    isLowEndDevice: lowEnd,
    allowLogoMotion: !prefersReducedMotion && !lowEnd,
    allowShimmer: !prefersReducedMotion && !lowEnd,
  }), [prefersReducedMotion, lowEnd])

  const setState = useCallback((next: BrandState) => dispatch(next), [])
  const value = useMemo<SpargsBrandValue>(
    () => ({ ...pair, setState, gate }),
    [pair, setState, gate],
  )

  return <SpargsBrandContext.Provider value={value}>{children}</SpargsBrandContext.Provider>
}

/**
 * Safe outside the provider (returns an idle, motion-disabled default) so the
 * logo stays SSR-safe and existing standalone renders do not throw.
 */
export function useSpargsBrand(): SpargsBrandValue {
  return useContext(SpargsBrandContext)
}
