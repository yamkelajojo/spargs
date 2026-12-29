import { SpargsLoadingIndicator } from './brand/SpargsLoadingIndicator';



/**

 * Shared loading status for Spargs screens.

 *

 * The paint flows through the emblem's own tones rather than a hard-coded

 * surface colour, so the same component reads on paper and on forest:

 *   - tone="brand" (default) → Spargs orange bars on light surfaces

 *   - tone="light"           → same mark on dark surfaces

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

      <SpargsLoadingIndicator

        size={size}

        tone={tone}

        decorative

      />

      <span className="sr-only">{label}</span>

    </span>

  );

}

