import { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { BAR_PATHS } from '../../brand/geometry';
import { brandTokens } from '../../brand/tokens';
import { useSpargsBrand } from './SpargsBrandProvider';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const LOOP_MS = 900;

function LoadingBar({ index, allowMotion }: { index: number; allowMotion: boolean }) {
  const opacity = useSharedValue(allowMotion ? 0.3 : 0.3 + index * 0.1);
  useEffect(() => {
    if (!allowMotion) return;
    opacity.value = withRepeat(
      withTiming(1, { duration: LOOP_MS, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    return () => {
      if (typeof opacity === 'object') opacity.value = 0.3;
    };
  }, [allowMotion, opacity]);

  const animatedProps = useAnimatedProps(() => ({ opacity: opacity.value }));
  return (
    <AnimatedPath
      testID="spargs-loading-bar"
      d={BAR_PATHS[index]}
      fill={brandTokens.colors.orange}
      animatedProps={animatedProps}
      accessible={false}
    />
  );
}

export interface SpargsLoadingIndicatorProps {
  size?: number;
  label?: string;
  decorative?: boolean;
}

/**
 * Indeterminate loader built from the Spargs horizon bars. Each bar breathes
 * on a staggered loop; reduced-motion users get a static opacity ramp. It is
 * deliberately not a progressbar (there is no determinate percentage).
 */
export function SpargsLoadingIndicator({
  size = 96,
  label = 'Loading',
  decorative = false,
}: SpargsLoadingIndicatorProps) {
  const { gate } = useSpargsBrand();
  const height = size * (150 / 280);

  return (
    <View
      testID="spargs-loading"
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'text'}
      accessibilityLiveRegion={decorative ? undefined : 'polite'}
      accessibilityLabel={decorative ? undefined : label}
      style={{ alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={size} height={height} viewBox="0 0 280 150" accessible={false}>
        {BAR_PATHS.map((_, i) => (
          <LoadingBar key={i} index={i} allowMotion={gate.allowLogoMotion} />
        ))}
      </Svg>
    </View>
  );
}
