import Svg, { Circle, Path } from 'react-native-svg';
import {
  CANNA_EMBLEM_PATH,
  CANNA_EMBLEM_SEED_RADIUS,
  CANNA_EMBLEM_VIEWBOX,
} from '../../lib/canna-emblem';
import { brand } from '../../theme/colors';

const TONE = {
  dark: { mark: brand.charcoal, seed: brand.yellow },
  light: { mark: brand.silver, seed: brand.yellow },
  bronze: { mark: brand.yellow, seed: brand.silver },
} as const;

export type CannaEmblemTone = keyof typeof TONE;

interface CannaEmblemProps {
  /** Square pixel size. Omit to fill the parent. */
  size?: number;
  tone?: CannaEmblemTone;
  accessibilityLabel?: string;
}

/**
 * The Canna Collective mark: an eight-lobed floral rosette with an eight-point
 * star cut-out and a subtle central seed.
 */
export function CannaEmblem({
  size,
  tone = 'dark',
  accessibilityLabel,
}: CannaEmblemProps) {
  const { mark, seed } = TONE[tone];

  return (
    <Svg
      width={size ?? '100%'}
      height={size ?? '100%'}
      viewBox={CANNA_EMBLEM_VIEWBOX}
      accessibilityLabel={accessibilityLabel}
      accessible={Boolean(accessibilityLabel)}
    >
      <Path
        d={CANNA_EMBLEM_PATH}
        fill={mark}
        fillRule="evenodd"
        clipRule="evenodd"
      />
      <Circle cx={0} cy={0} r={CANNA_EMBLEM_SEED_RADIUS} fill={seed} />
    </Svg>
  );
}
