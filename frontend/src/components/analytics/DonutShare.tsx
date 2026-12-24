'use client'

import { useState } from 'react'
import { CATEGORICAL } from './palette'

export interface ShareSlice {
  id: number
  name: string
  value: number
  share: number
  delta: number | null
}

interface DonutShareProps {
  slices: ShareSlice[]
  centerLabel: string
  formatValue: (value: number) => string
}

/**
 * Category share as one ring plus its legend.
 *
 * The ring is stroked circle segments (exact arc lengths, no path maths), and
 * hovering either a segment or its legend row highlights both ways.
 */
export default function DonutShare({ slices, centerLabel, formatValue }: DonutShareProps) {
  const [active, setActive] = useState<number | null>(null)

  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  const size = 168
  const stroke = 22
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius

  if (total <= 0) {
    return <p className="py-6 text-sm text-slate-500">No product sales recorded for this period.</p>
  }

  let offset = 0
  const segments = slices.map((slice, index) => {
    const length = (slice.value / total) * circumference
    const segment = { slice, index, length, offset }
    offset += length

    return segment
  })

  return (
    <div className="flex flex-col items-center gap-5 @sm:flex-row @sm:items-start">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`Category share: ${slices.map((slice) => `${slice.name} ${slice.share}%`).join(', ')}`}
        className="shrink-0"
      >
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#EDF4FB" strokeWidth={stroke} />
          {segments.map(({ slice, index, length, offset: start }) => (
            <circle
              key={slice.id}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={CATEGORICAL[index % CATEGORICAL.length]}
              strokeWidth={active === index ? stroke + 4 : stroke}
              strokeDasharray={`${Math.max(length - 2, 0)} ${circumference - Math.max(length - 2, 0)}`}
              strokeDashoffset={-start}
              className="transition-[stroke-width] duration-150"
              onPointerEnter={() => setActive(index)}
              onPointerLeave={() => setActive(null)}
            />
          ))}
        </g>
        <text x={size / 2} y={size / 2 - 4} textAnchor="middle" fontSize={10} fill="#64748B">
          {centerLabel}
        </text>
        <text x={size / 2} y={size / 2 + 14} textAnchor="middle" fontSize={15} fontWeight={700} fill="#0A1628">
          {formatValue(total)}
        </text>
      </svg>

      <ul className="w-full min-w-0 space-y-1.5">
        {slices.map((slice, index) => (
          <li
            key={slice.id}
            onPointerEnter={() => setActive(index)}
            onPointerLeave={() => setActive(null)}
            className={`flex items-center gap-2.5 rounded-md px-1.5 py-1 transition-colors ${active === index ? 'bg-powder' : ''}`}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: CATEGORICAL[index % CATEGORICAL.length] }}
            />
            <span className="min-w-0 flex-1 truncate text-xs text-slate-600">{slice.name}</span>
            <span className="text-xs font-semibold text-foreground tabular-nums">{slice.share}%</span>
            {slice.delta !== null && (
              <span
                className={`w-14 text-right text-[11px] tabular-nums ${slice.delta >= 0 ? 'text-success' : 'text-error'}`}
              >
                {slice.delta > 0 ? '+' : ''}
                {slice.delta}%
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
