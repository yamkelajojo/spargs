import Link from 'next/link'
import { CHART } from './palette'

export interface RankedRow {
  key: string | number
  label: string
  value: number
  valueLabel: string
  /** Right-aligned secondary fact, e.g. "4 orders". */
  secondary?: string
  /** Bar width, 0–100. */
  sharePct: number
  href?: string
}

interface RankedBarsProps {
  rows: RankedRow[]
  color?: string
  emptyMessage?: string
  /** Index column style: ranks are information only when order matters. */
  showRank?: boolean
}

/**
 * Ranked list with share bars. A ranked list is the honest chart for "which
 * items matter most": names stay readable and magnitude is a length, not an
 * angle.
 */
export default function RankedBars({ rows, color = CHART.orange, emptyMessage = 'Nothing recorded yet.', showRank = true }: RankedBarsProps) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-500">{emptyMessage}</p>
  }

  return (
    <ol className="divide-y divide-paleBlue/70">
      {rows.map((row, index) => {
        const body = (
          <>
            <div className="flex items-baseline gap-3">
              {showRank && (
                <span className="w-6 shrink-0 text-[11px] font-semibold text-slate-400 tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{row.label}</span>
              <span className="shrink-0 text-sm font-semibold text-foreground tabular-nums">{row.valueLabel}</span>
            </div>
            <div className={`mt-1.5 flex items-center gap-3 ${showRank ? 'pl-9' : ''}`}>
              <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-powder">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.min(Math.max(row.sharePct, 0), 100)}%`, background: color }}
                />
              </div>
              {row.secondary && <span className="shrink-0 text-[11px] text-slate-400 tabular-nums">{row.secondary}</span>}
            </div>
          </>
        )

        return (
          <li key={row.key} className="py-2.5 first:pt-0 last:pb-0">
            {row.href ? (
              <Link href={row.href} className="block rounded-md transition-colors hover:bg-powder/50 -mx-2 px-2">
                {body}
              </Link>
            ) : (
              body
            )}
          </li>
        )
      })}
    </ol>
  )
}
