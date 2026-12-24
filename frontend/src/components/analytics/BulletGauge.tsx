import { CHART } from './palette'

interface BulletGaugeProps {
  /** On-time percentage; null when no delivered order carried a promise. */
  pct: number | null
  label: string
}

/**
 * On-time promise against a full track. Colour states the band (>90 good,
 * >70 watch, else late-heavy) and the label says what is being measured.
 */
export default function BulletGauge({ pct, label }: BulletGaugeProps) {
  if (pct === null) {
    return (
      <div className="rounded-lg border border-paleBlue bg-powder/60 px-4 py-3 text-sm text-slate-600">
        No delivered order carried a promised time, so punctuality cannot be scored yet.
      </div>
    )
  }

  const fill = pct >= 90 ? CHART.success : pct >= 70 ? CHART.orange : CHART.error

  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="font-display text-3xl font-bold tracking-tight text-foreground tabular-nums">{pct}%</span>
        <span className="text-xs text-slate-500">{label}</span>
      </div>
      <div
        className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-paleBlue"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label}
      >
        <div className="h-full rounded-full" style={{ width: `${Math.min(Math.max(pct, 0), 100)}%`, background: fill }} />
      </div>
    </div>
  )
}
