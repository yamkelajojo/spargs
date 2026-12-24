import type { ReactNode } from 'react'

interface SectionCardProps {
  id: string
  title: string
  description?: string
  /** Right-aligned control (toggle, link). */
  action?: ReactNode
  loading?: boolean
  error?: unknown
  isEmpty?: boolean
  emptyMessage?: string
  /** Grid placement from the parent bento layout. */
  className?: string
  children: ReactNode
}

/**
 * One analytics section: heading with its own action, then either the chart,
 * a skeleton, an honest empty note or a retryable error. Every section owns
 * its state so one failed query never blanks the page. The body is a query
 * container: inner layouts respond to the tile's width, not the viewport's.
 */
export default function SectionCard({
  id,
  title,
  description,
  action,
  loading = false,
  error = null,
  isEmpty = false,
  emptyMessage = 'Nothing recorded for this period yet.',
  className = '',
  children,
}: SectionCardProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-32 ${className}`}>
      <div className="flex h-full flex-col rounded-card border border-border bg-white">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-paleBlue/70 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={`${id}-title`} className="font-display text-base font-bold tracking-tight text-foreground sm:text-lg">
              {title}
            </h2>
            {description && <p className="mt-0.5 max-w-[65ch] text-xs leading-relaxed text-slate-500">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>

        <div className="@container flex-1 px-5 py-5 sm:px-6">
          {loading ? (
            <div className="space-y-3" aria-hidden="true">
              <div className="h-3 w-1/3 rounded bg-powder" />
              <div className="h-24 rounded-lg bg-powder/70" />
              <div className="h-3 w-1/2 rounded bg-powder" />
            </div>
          ) : error ? (
            <div className="rounded-lg border border-error/20 bg-error/5 px-4 py-3 text-sm text-error">
              This section could not load. Check the connection and press Refresh.
            </div>
          ) : isEmpty ? (
            <p className="py-8 text-center text-sm text-slate-500">{emptyMessage}</p>
          ) : (
            children
          )}
        </div>
      </div>
    </section>
  )
}
