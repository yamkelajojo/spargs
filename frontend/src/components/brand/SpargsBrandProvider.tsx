'use client'



import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { useReducedMotion } from 'motion/react'



export interface BrandGate {

  prefersReducedMotion: boolean

  isLowEndDevice: boolean

  allowLogoMotion: boolean

  allowShimmer: boolean

}



export interface SpargsBrandValue {

  gate: BrandGate

}



const DEFAULT_VALUE: SpargsBrandValue = {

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



/**

 * Owns only the motion capability gate. Brand state is explicit at each call

 * site (`<SpargsLogo state={...} />`), so a page cannot leak a mood into the

 * header or footer.

 */

export function SpargsBrandProvider({ children }: { children: ReactNode }) {

  const reducedMotion = useReducedMotion()

  const [lowEnd, setLowEnd] = useState(false)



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



  const value = useMemo<SpargsBrandValue>(() => ({ gate }), [gate])



  return <SpargsBrandContext.Provider value={value}>{children}</SpargsBrandContext.Provider>

}



/**

 * Safe outside the provider (returns a motion-disabled default) so the logo

 * stays SSR-safe and standalone renders do not throw.

 */

export function useSpargsBrand(): SpargsBrandValue {

  return useContext(SpargsBrandContext)

}

