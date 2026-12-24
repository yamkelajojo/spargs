import { BAR_PATHS } from '@/brand/geometry'

export interface SpargsLoadingIndicatorProps {
  size?: number
  className?: string
  label?: string
  decorative?: boolean
  tone?: 'brand' | 'light'
}

export function SpargsLoadingIndicator({
  size = 32,
  className = '',
  label = 'Loading',
  decorative = false,
  tone = 'brand',
}: SpargsLoadingIndicatorProps) {
  const barTone = tone === 'light' ? 'bg-white' : 'bg-accent'
  return (
    <span
      className={`inline-flex items-center justify-center ${className}`.trim()}
      style={{ width: size, height: size }}
      role={decorative ? undefined : 'progressbar'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
    >
      <span className="flex h-full w-full items-center justify-center gap-[2px]" aria-hidden="true">
        {Array.from({ length: BAR_PATHS.length }, (_, i) => (
          <span key={i} className={`spargs-bar-pulse h-1/2 flex-1 rounded-full ${barTone}`} style={{ animationDelay: `${i * 90}ms` }} />
        ))}
      </span>
    </span>
  )
}
