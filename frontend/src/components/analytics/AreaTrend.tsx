'use client'

import { useId, useMemo, useState } from 'react'
import { max } from 'd3-array'
import { scaleLinear, scalePoint } from 'd3-scale'
import { area as areaShape, curveMonotoneX, line as lineShape } from 'd3-shape'
import { formatZar } from '@/lib/money'
import { axisDate, compactZar, useElementWidth } from './chart-utils'
import { HAIRLINE } from './palette'

export interface TrendPoint {
  date: string
  value: number
  /** Same point in the previous period, overlaid as a dashed line. */
  previous?: number
}

interface AreaTrendProps {
  points: TrendPoint[]
  color: string
  height?: number
  format?: (value: number) => string
  ariaLabel: string
  /** Tick formatter for the Y axis; defaults to compact money. */
  formatTick?: (value: number) => string
}

const MARGIN = { top: 14, right: 10, bottom: 26, left: 52 }

/**
 * Daily trend with a previous-period ghost line.
 *
 * Drawn with d3 scales and shape generators into React-owned SVG: the geometry
 * is d3's, the DOM stays React's. Hover reads the nearest day; keyboard and
 * screen readers get the summary through the accessible label.
 */
export default function AreaTrend({
  points,
  color,
  height = 220,
  format = formatZar,
  ariaLabel,
  formatTick = compactZar,
}: AreaTrendProps) {
  const [wrapRef, width] = useElementWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  // SVG ids cannot carry React's separator characters safely inside url(#…).
  const gradientId = `trend-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  const innerWidth = Math.max(width - MARGIN.left - MARGIN.right, 1)
  const innerHeight = height - MARGIN.top - MARGIN.bottom

  const geometry = useMemo(() => {
    const peak = max(points, (point) => Math.max(point.value, point.previous ?? 0)) ?? 0
    const x = scalePoint<string>()
      .domain(points.map((point) => point.date))
      .range([0, innerWidth])
    const y = scaleLinear()
      .domain([0, peak > 0 ? peak : 1])
      .nice()
      .range([innerHeight, 0])

    const line = lineShape<TrendPoint>()
      .x((point) => x(point.date) ?? 0)
      .y((point) => y(point.value))
      .curve(curveMonotoneX)

    const area = areaShape<TrendPoint>()
      .x((point) => x(point.date) ?? 0)
      .y0(innerHeight)
      .y1((point) => y(point.value))
      .curve(curveMonotoneX)

    const previousLine = lineShape<TrendPoint>()
      .x((point) => x(point.date) ?? 0)
      .y((point) => y(point.previous ?? 0))
      .curve(curveMonotoneX)

    const tickEvery = Math.max(1, Math.ceil(points.length / 6))

    return {
      x,
      y,
      linePath: line(points) ?? '',
      areaPath: area(points) ?? '',
      previousPath: points.some((point) => point.previous !== undefined) ? previousLine(points) ?? '' : null,
      yTicks: y.ticks(4),
      xTicks: points.filter((_, index) => index % tickEvery === 0),
    }
  }, [points, innerWidth, innerHeight])

  if (width === 0) {
    return <div ref={wrapRef} style={{ height }} />
  }

  const shown = hover !== null ? points[hover] : points[points.length - 1]

  return (
    <div ref={wrapRef} className="relative">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={ariaLabel}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          const pointerX = event.clientX - rect.left - MARGIN.left
          let nearest = 0
          points.forEach((point, index) => {
            const distance = Math.abs((geometry.x(point.date) ?? 0) - pointerX)
            const best = Math.abs((geometry.x(points[nearest].date) ?? 0) - pointerX)
            if (distance < best) nearest = index
          })
          setHover(nearest)
        }}
        onPointerLeave={() => setHover(null)}
      >
        <title>{ariaLabel}</title>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.2} />
            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>

        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          {geometry.yTicks.map((tick) => (
            <g key={tick} transform={`translate(0,${geometry.y(tick)})`}>
              <line x2={innerWidth} stroke={HAIRLINE} strokeDasharray="2 4" />
              <text x={-8} textAnchor="end" dominantBaseline="middle" fontSize={10} fill="#64748B">
                {formatTick(tick)}
              </text>
            </g>
          ))}

          {geometry.xTicks.map((point) => (
            <text
              key={point.date}
              x={geometry.x(point.date) ?? 0}
              y={innerHeight + 18}
              textAnchor="middle"
              fontSize={10}
              fill="#64748B"
            >
              {axisDate(point.date)}
            </text>
          ))}

          <path d={geometry.areaPath} fill={`url(#${gradientId})`} />
          {geometry.previousPath && (
            <path d={geometry.previousPath} fill="none" stroke="#A8C5DF" strokeWidth={1.5} strokeDasharray="4 4" />
          )}
          <path d={geometry.linePath} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />

          {hover !== null && (
            <g>
              <line
                x1={geometry.x(points[hover].date) ?? 0}
                x2={geometry.x(points[hover].date) ?? 0}
                y1={0}
                y2={innerHeight}
                stroke={color}
                strokeOpacity={0.35}
              />
              <circle
                cx={geometry.x(points[hover].date) ?? 0}
                cy={geometry.y(points[hover].value)}
                r={4}
                fill="#FFFFFF"
                stroke={color}
                strokeWidth={2}
              />
            </g>
          )}
        </g>
      </svg>

      {/* Readout lives under the plot so it can never occlude the line. */}
      <p className="mt-1 flex h-5 items-baseline gap-2 pl-[52px] text-[11px]">
        {shown && (
          <>
            <span className="font-medium text-slate-500">{axisDate(shown.date)}</span>
            <span className="font-semibold text-foreground tabular-nums">{format(shown.value)}</span>
            {shown.previous !== undefined && shown.previous > 0 && (
              <span className="text-slate-400 tabular-nums">was {format(shown.previous)}</span>
            )}
          </>
        )}
      </p>
    </div>
  )
}
