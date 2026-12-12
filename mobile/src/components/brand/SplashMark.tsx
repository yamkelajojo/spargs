import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  commandsToSvgPath,
  MARK_HEIGHT,
  MARK_LINES,
  MARK_WIDTH,
  S_PATH,
  S_PATH_LENGTH,
  type PathCommand,
} from '../../brand/geometry';
import { themeColors, type SpargsTheme } from '../../brand/tokens';
import { useReducedMotion } from '../shared/useReducedMotion';
import type { SharedValue } from 'react-native-reanimated';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * SplashMark - the branded launch animation.
 *
 * Choreography (one shared progress value drives everything):
 *   1. the S contour draws itself on from the tip (stroke dash-offset),
 *   2. the motion lines fade in one by one, staggered outward from the centre,
 *   3. the S fill blooms in as the stroke fades out,
 *   4. the wordmark rises under the settled mark,
 *   5. a gentle breathing scale loops while the app finishes booting.
 *
 * Reduce Motion lands straight on the final static frame.
 */
export function SplashMark({
  size = 160,
  tone = 'dark-surface',
  showWordmark = true,
}: {
  size?: number;
  tone?: SpargsTheme;
  showWordmark?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const palette = themeColors[tone];
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  const breath = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      progress.value = 1;
      breath.value = 1;
      return;
    }
    progress.value = 0;
    breath.value = withRepeat(
      withSequence(
        withTiming(1.025, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    progress.value = withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) });
    return () => {
      breath.value = 1;
    };
  }, [breath, progress, reduceMotion]);

  const markProps = useAnimatedProps(() => {
    const p = progress.value;
    const draw = interpolate(p, [0, 0.55], [1, 0], Extrapolation.CLAMP);
    const fill = interpolate(p, [0.45, 0.72], [0, 1], Extrapolation.CLAMP);
    const stroke = interpolate(p, [0.5, 0.72], [1, 0], Extrapolation.CLAMP);
    return {
      strokeDashoffset: S_PATH_LENGTH * draw,
      fillOpacity: fill,
      strokeOpacity: stroke,
    };
  });

  const breathStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breath.value }],
  }));

  const wordmarkStyle = useAnimatedStyle(() => {
    const t = interpolate(progress.value, [0.55, 0.85], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: t,
      transform: [{ translateY: 6 * (1 - t) }],
    };
  });

  const height = size * (MARK_HEIGHT / MARK_WIDTH);

  return (
    <Animated.View style={[{ alignItems: 'center' }, breathStyle]}>
      <Svg width={size} height={height} viewBox={`0 0 ${MARK_WIDTH} ${MARK_HEIGHT}`}>
        {MARK_LINES.map((line, index) => (
          <MotionLine key={index} commands={line} index={index} progress={progress} color={palette.accent} />
        ))}
        <AnimatedPath
          animatedProps={markProps}
          d={S_PATH}
          fill={palette.primary}
          fillOpacity={0}
          stroke={palette.primary}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeDasharray={String(S_PATH_LENGTH)}
        />
      </Svg>
      {showWordmark ? (
        <Animated.View style={[{ marginTop: 4 }, wordmarkStyle]}>
          <Text
            style={{
              color: palette.primary,
              fontSize: size * 0.24,
              fontWeight: '800',
              letterSpacing: -0.5,
            }}
          >
            Spargs
          </Text>
        </Animated.View>
      ) : (
        <View />
      )}
    </Animated.View>
  );
}

/**
 * One motion line. Kept as its own component so each line can own its animated
 * props (hooks cannot be called in a loop inside SplashMark).
 */
function MotionLine({
  commands,
  index,
  progress,
  color,
}: {
  commands: readonly PathCommand[];
  index: number;
  progress: SharedValue<number>;
  color: string;
}) {
  const d = commandsToSvgPath(commands);

  const animatedProps = useAnimatedProps(() => {
    const t = interpolate(
      progress.value,
      [0.12 + index * 0.045, 0.5 + index * 0.045],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return { opacity: t };
  });

  return <AnimatedPath animatedProps={animatedProps} d={d} fill={color} opacity={0} />;
}
