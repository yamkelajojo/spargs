import {
  CANNA_EMBLEM_PATH,
  CANNA_EMBLEM_SEED_RADIUS,
  CANNA_EMBLEM_VIEWBOX,
} from '@/lib/canna-emblem';

const TONE = {
  /** Dark botanical ink for paper / light surfaces. */
  dark: { mark: '#254B3B', seed: '#8A5B22' },
  /** Warm paper ink for forest / dark surfaces. */
  light: { mark: '#F6F2E9', seed: '#F3E7D3' },
  /** Restrained bronze monochrome. */
  bronze: { mark: '#8A5B22', seed: '#F6F2E9' },
} as const;

export type CannaEmblemTone = keyof typeof TONE;

export interface CannaEmblemProps {
  /** Square pixel size. Omit to fill the parent. */
  size?: number;
  tone?: CannaEmblemTone;
  className?: string;
  /** Accessible name. Omit for decorative marks beside a text wordmark. */
  title?: string;
}

/**
 * The Canna Collective mark: an eight-lobed floral rosette with an eight-point
 * star cut-out and a bronze seed at its heart.
 */
export function CannaEmblem({ size, tone = 'dark', className, title }: CannaEmblemProps) {
  const { mark, seed } = TONE[tone];

  return (
    <svg
      width={size ?? '100%'}
      height={size ?? '100%'}
      viewBox={CANNA_EMBLEM_VIEWBOX}
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <path
        d={CANNA_EMBLEM_PATH}
        fill={mark}
        fillRule="evenodd"
        clipRule="evenodd"
      />
      <circle cx={0} cy={0} r={CANNA_EMBLEM_SEED_RADIUS} fill={seed} />
    </svg>
  );
}
