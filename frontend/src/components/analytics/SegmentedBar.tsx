export interface Segment {
  key: string
  label: string
  value: number
  color: string
}

interface SegmentedBarProps {
  title: string
  segments: Segment[]
  /** Rendered under the bar, e.g. "average basket R 145.20". */
  footnote?: string
}

/**
 * One proportion bar per dimension with a keyed legend. Three of these in a
 * row answer "who orders, how do they get it, how do they pay" faster than
 * three pies.
 */
export default function SegmentedBar({ title, segments, footnote }: SegmentedBarProps) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-xs font-semibold text-slate-600">{title}</h3>
        <span className="text-[11px] text-slate-400 tabular-nums">{total} total</span>
      </div>

      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-powder" role="img" aria-label={`${title}: ${segments.map((s) => `${s.label} ${s.value}`).join(', ')}`}>
        {total > 0 &&
          segments.map((segment) => (
            <div
              key={segment.key}
              title={`${segment.label}: ${segment.value}`}
              style={{ width: `${(segment.value / total) * 100}%`, background: segment.color }}
            />
          ))}
      </div>

      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {segments.map((segment) => (
          <li key={segment.key} className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: segment.color }} />
            {segment.label}
            <span className="font-semibold text-foreground tabular-nums">{segment.value}</span>
          </li>
        ))}
      </ul>

      {footnote && <p className="mt-1.5 text-[11px] text-slate-400">{footnote}</p>}
    </div>
  )
}
