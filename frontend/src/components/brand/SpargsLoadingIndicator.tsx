export interface SpargsLoadingIndicatorProps {
  size?: number
  className?: string
  label?: string
  decorative?: boolean
}

export function SpargsLoadingIndicator({
  size = 32,
  className = '',
  label = 'Loading',
  decorative = false,
}: SpargsLoadingIndicatorProps) {
  return (
    <span
      className={`inline-flex items-center justify-center ${className}`.trim()}
      style={{ width: size, height: size }}
      role={decorative ? undefined : 'progressbar'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
    >
      <span className="flex w-full items-center justify-center gap-[2px]" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="spargs-bar-pulse h-1/2 flex-1 rounded-full bg-accent" style={{ animationDelay: `${i * 90}ms` }} />
        ))}
      </span>
    </span>
  )
}
