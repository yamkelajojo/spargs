import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { brand } from '../../theme/colors';
import { CannaEmblem, type CannaEmblemTone } from './CannaEmblem';
import { useReducedMotion } from './useReducedMotion';

const ORBIT_MS = 1500;
const BLOOM_MS = 3400;
const BREATHE_MS = 1900;

interface CannaSpinnerProps {
  /** Square pixel size. Defaults to 32. */
  size?: number;
  /** Mark tone for dark or light surfaces. */
  tone?: CannaEmblemTone;
  /** Accessible label announced while the spinner is visible. */
  label?: string;
  /** Render as presentation only when visible text already announces status. */
  decorative?: boolean;
}

/**
 * The Canna emblem as a loading indicator.
 *
 * A yellow arc orbits while the rosette counter-rotates and breathes. The two
 * motions have different periods (1.5s / 3.4s), so the mark never snaps back to
 * a predictable pose. Reduced-motion users get the static emblem.
 */
export function CannaSpinner({
  size = 32,
  tone = 'dark',
  label = 'Loading',
  decorative = false,
}: CannaSpinnerProps) {
  const reduceMotion = useReducedMotion();
  const orbit = useSharedValue(0);
  const bloom = useSharedValue(0);
  const breathe = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(orbit);
      cancelAnimation(bloom);
      cancelAnimation(breathe);
      orbit.value = 0;
      bloom.value = 0;
      breathe.value = 1;
      return;
    }

    orbit.value = withRepeat(
      withTiming(360, { duration: ORBIT_MS, easing: Easing.linear }),
      -1,
    );
    bloom.value = withRepeat(
      withTiming(-360, { duration: BLOOM_MS, easing: Easing.linear }),
      -1,
    );
    breathe.value = withRepeat(
      withTiming(1.03, { duration: BREATHE_MS, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );

    return () => {
      cancelAnimation(orbit);
      cancelAnimation(bloom);
      cancelAnimation(breathe);
    };
  }, [reduceMotion, orbit, bloom, breathe]);

  const orbitStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbit.value}deg` }],
  }));
  const bloomStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${bloom.value}deg` }, { scale: breathe.value }],
  }));

  const orbitColor = brand.yellow;

  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole={decorative ? undefined : 'progressbar'}
      accessibilityLabel={decorative ? undefined : label}
    >
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', width: size, height: size }, orbitStyle]}
      >
        <Svg width={size} height={size} viewBox="0 0 64 64">
          <Circle
            cx={32}
            cy={32}
            r={29.5}
            fill="none"
            stroke={orbitColor}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeDasharray="18 82"
          />
        </Svg>
      </Animated.View>
      <Animated.View pointerEvents="none" style={bloomStyle}>
        <CannaEmblem size={size * 0.58} tone={tone} />
      </Animated.View>
    </View>
  );
}
