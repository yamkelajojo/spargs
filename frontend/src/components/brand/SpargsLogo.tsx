'use client'

import { useEffect, useRef, useState } from 'react'
import { animate } from 'motion/react'
import { interpolatePath } from 'd3-interpolate-path'
import { BAR_PATHS, MARK_HEIGHT, MARK_WIDTH } from '@/brand/geometry'
import { MORPH_TARGETS, resolveEase, type BrandState } from '@/brand/morphs'
import { themeColors, type SpargsTheme, type SpargsVariant } from '@/brand/tokens'
import { useSpargsBrand } from './SpargsBrandProvider'

export interface SpargsLogoProps {
  variant?: SpargsVariant
  theme?: SpargsTheme
  state?: BrandState
  size?: number
  subBrand?: string
  className?: string
  title?: string
  decorative?: boolean
}

export function SpargsLogo({
  variant = 'horizontal-lockup',
  theme = 'full-color',
  state,
  size = 180,
  subBrand,
  className = '',
  title = 'Spargs',
  decorative = false,
}: SpargsLogoProps) {
  const { state: liveState, gate } = useSpargsBrand()
  const activeState = state ?? liveState
  const config = MORPH_TARGETS[activeState]
  const palette = themeColors[theme]
  const [path, setPath] = useState(config.path)
  const fromPath = useRef(config.path)

  // SSR-safe first paint uses the target path. Only animate once mounted and
  // only when the motion gate allows it (reduced motion / low-end devices opt out).
  useEffect(() => {
    if (!gate.allowLogoMotion || config.duration === 0 || fromPath.current === config.path) {
      setPath(config.path)
      fromPath.current = config.path
      return
    }

    const interpolate = interpolatePath(fromPath.current, config.path)
    const controls = animate(0, 1, {
      duration: config.duration,
      ease: resolveEase(config.ease),
      onUpdate: (t) => setPath(interpolate(t)),
      onComplete: () => { fromPath.current = config.path },
    })
    return () => controls.stop()
  }, [activeState, config, gate.allowLogoMotion])

  const compact = variant === 'horizontal-compact'
  const horizontal = compact || variant === 'horizontal-lockup' || variant === 'sub-brand-lockup'
  const wordmarkOnly = variant === 'wordmark-only'
  const solid = variant === 'monogram-solid-s'
  const label = title || 'Spargs'
  const viewBox = horizontal ? '0 0 600 168' : wordmarkOnly ? '0 0 400 110' : variant === 'primary-stacked' ? '0 0 400 292' : `0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`
  const svgWidth = horizontal ? size : wordmarkOnly ? size : Math.round(size * (variant === 'primary-stacked' ? 400 / 292 : MARK_WIDTH / MARK_HEIGHT))
  const svgHeight = horizontal ? Math.round(size * 0.28) : wordmarkOnly ? Math.round(size * 0.275) : variant === 'primary-stacked' ? size : Math.round(size * MARK_HEIGHT / MARK_WIDTH)
  const showBars = !solid && !wordmarkOnly && config.barsBehavior !== 'hidden'
  const barOpacity = config.barsTargetOpacity
  const pulseBars = gate.allowLogoMotion && config.barsBehavior === 'sunrise-pulse'

  return (
    <span
      className={`spargs-logo inline-flex max-w-full items-center ${horizontal ? '' : 'flex-col'} ${className}`.trim()}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      data-brand-state={activeState}
      data-animated={String(gate.allowLogoMotion)}
    >
      <svg width={svgWidth} height={svgHeight} viewBox={viewBox} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="shrink-0 select-none">
        {wordmarkOnly ? (
          <text x="200" y="84" fill={palette.primary} textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="800" fontSize="82" letterSpacing="-3.4">Spargs</text>
        ) : (
          <>
            <g transform={horizontal ? 'translate(12 10) scale(.88)' : variant === 'primary-stacked' ? 'translate(60 19)' : undefined}>
              {showBars && BAR_PATHS.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill={palette.accent}
                  opacity={barOpacity}
                  data-spargs-bar=""
                  className={pulseBars ? 'spargs-bar-pulse' : undefined}
                />
              ))}
              <path d={path} fill={palette.primary} />
            </g>
            {horizontal ? (
              <>
                <text x="274" y="98" fill={palette.primary} fontFamily="Georgia, 'Times New Roman', serif" fontWeight="800" fontSize="66" letterSpacing="-2.6">Spargs</text>
                {variant === 'sub-brand-lockup' && subBrand && <text x="278" y="130" fill={palette.primary} fontFamily="Arial, sans-serif" fontWeight="600" fontSize="13" letterSpacing="2">{subBrand.toUpperCase()}</text>}
              </>
            ) : variant === 'primary-stacked' ? (
              <>
                <text x="200" y="228" fill={palette.primary} textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="800" fontSize="73" letterSpacing="-2.7">Spargs</text>
                <path d="M146 255h108" stroke={palette.accent} strokeWidth="2" />
              </>
            ) : null}
          </>
        )}
      </svg>
    </span>
  )
}
