interface DeltaChipProps {
  /** Percentage change; null means the previous period had nothing to compare against. */
  value: number | null
  suffix?: string
  /** Invert the colour meaning (e.g. cancellations going up is bad). */
  invert?: boolean
}

/**
 * Signed change against the previous period. The sign carries the meaning
 * (a drawn arrow would be an icon system of its own); colour only reinforces.
 */
export default function DeltaChip({ value, suffix = 'vs previous', invert = false }: DeltaChipProps) {
  if (value === null) {
    return <span className="text-[11px] text-slate-400">no previous data</span>
  }

  const good = invert ? value <= 0 : value >= 0
  const tone = value === 0 ? 'text-slate-500' : good ? 'text-success' : 'text-error'

  return (
    <span className={`inline-flex items-baseline gap-1 text-[11px] font-medium ${tone}`}>
      <span className="tabular-nums">
        {value > 0 ? '+' : ''}
        {value}%
      </span>
      <span className="font-normal text-slate-400">{suffix}</span>
    </span>
  )
}
