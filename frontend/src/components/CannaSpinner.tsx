import { CannaEmblem, type CannaEmblemTone } from './CannaEmblem';

export interface CannaSpinnerProps {
  /** Square pixel size. Defaults to 32. */
  size?: number;
  /** Ink tone: `dark` for paper surfaces, `light` for forest surfaces. */
  tone?: CannaEmblemTone;
  className?: string;
  /** Accessible label announced while the spinner is visible. */
  label?: string;
  /**
   * Render as presentation only. Use when a parent already exposes a live
   * status region, so screen readers hear the message once.
   */
  decorative?: boolean;
}

/**
 * The Canna emblem as a loading indicator.
 *
 * A bronze arc orbits while the rosette counter-rotates and breathes. The two
 * motions have different periods (1.5s / 3.4s), so the mark never snaps back to
 * a predictable pose. Reduced-motion users get the static emblem.
 */
export function CannaSpinner({
  size = 32,
  tone = 'dark',
  className,
  label = 'Loading',
  decorative = false,
}: CannaSpinnerProps) {
  return (
    <span
      className={`cc-spinner ${className ?? ''}`}
      style={{
        width: size,
        height: size,
        color: tone === 'light' ? '#F3E7D3' : '#8A5B22',
      }}
      role={decorative ? undefined : 'progressbar'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
    >
      <svg
        className="cc-spinner__orbit"
        viewBox="0 0 64 64"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          cx="32"
          cy="32"
          r="29.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="18 82"
        />
      </svg>
      <span className="cc-spinner__bloom">
        <CannaEmblem tone={tone} className="cc-spinner__mark" />
      </span>
    </span>
  );
}
