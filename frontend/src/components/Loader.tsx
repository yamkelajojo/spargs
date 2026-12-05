import { CannaSpinner } from './CannaSpinner';

/**
 * Canna Collective loading indicator — the emblem as a spinner.
 *
 * The paint flows through the emblem's own tones rather than a hard-coded
 * surface colour, so the same component reads on paper and on forest:
 *   - tone="brand" (default) → forest emblem and bronze orbit on light surfaces
 *   - tone="light"           → paper emblem and pale bronze orbit on dark surfaces
 *
 * The wrapper owns the accessible status message. The spinner itself is
 * decorative so assistive tech announces "Loading" once, not twice.
 */
export function Loader({
  className,
  tone = 'brand',
  size = 32,
  label = 'Loading',
}: {
  className?: string;
  tone?: 'brand' | 'light';
  size?: number;
  label?: string;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center ${className ?? ''}`}
      role="status"
      aria-live="polite"
    >
      <CannaSpinner
        size={size}
        tone={tone === 'light' ? 'light' : 'dark'}
        decorative
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
