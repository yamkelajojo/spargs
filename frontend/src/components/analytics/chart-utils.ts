'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

/**
 * Width of an element tracked through ResizeObserver.
 *
 * Charts draw at real pixel widths (a stretched viewBox would distort type and
 * stroke weights), so every SVG chart measures its container instead of
 * guessing a size.
 */
export function useElementWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    // jsdom and older browsers have no ResizeObserver: draw at the element's
    // current width once instead of crashing the chart.
    if (typeof ResizeObserver === 'undefined') {
      setWidth(element.clientWidth || 640)
      return
    }

    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width ?? 0
      setWidth((current) => (Math.abs(current - next) > 0.5 ? next : current))
    })
    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  return [ref, width]
}

/** Compact money for axis ticks: R 850, R 1.2k, R 18k, R 1.4m. */
export function compactZar(value: number): string {
  const abs = Math.abs(value)
  const trim = (n: number) => n.toFixed(1).replace(/\.0$/, '')

  if (abs >= 1_000_000) return `R ${trim(value / 1_000_000)}m`
  if (abs >= 1_000) return `R ${trim(value / 1_000)}k`

  return `R ${Math.round(value)}`
}

/** Compact plain count: 950, 1.2k, 18k. */
export function compactCount(value: number): string {
  const abs = Math.abs(value)
  const trim = (n: number) => n.toFixed(1).replace(/\.0$/, '')

  if (abs >= 1_000_000) return `${trim(value / 1_000_000)}m`
  if (abs >= 1_000) return `${trim(value / 1_000)}k`

  return String(Math.round(value))
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

/**
 * "12 Dec" from a YYYY-MM-DD string.
 *
 * Parsed by hand on purpose: `new Date('2026-12-12')` is UTC midnight and
 * renders as the previous day in negative-offset timezones.
 */
export function axisDate(iso: string): string {
  const [, month, day] = iso.split('-').map(Number)

  return `${day} ${MONTHS[(month ?? 1) - 1]}`
}
