import { useEffect, useMemo } from 'react';
import { View, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { BAR_PATHS } from '../../brand/geometry';
import { MORPH_TARGETS, type BrandState } from '../../brand/morphs';
import { themeColors, type SpargsTheme, type SpargsVariant } from '../../brand/tokens';
import { buildMorphFrames } from './morphFrames';
import { useSpargsBrand } from './SpargsBrandProvider';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export interface SpargsLogoProps {
  variant?: SpargsVariant;
  theme?: SpargsTheme;
  state?: BrandState;
  size?: number;
  subBrand?: string;
  accessibilityLabel?: string;
  decorative?: boolean;
}

const WORDMARK_VARIANTS: SpargsVariant[] = [
  'primary-stacked',
  'horizontal-lockup',
  'horizontal-compact',
  'sub-brand-lockup',
];

export function SpargsLogo({
  variant = 'monogram-mark',
  theme = 'full-color',
  state,
  size = 120,
  subBrand,
  accessibilityLabel,
  decorative = false,
}: SpargsLogoProps) {
  const { state: liveState, previousState, gate } = useSpargsBrand();
  const activeState = state ?? liveState;
  const config = MORPH_TARGETS[activeState];
  const palette = themeColors[theme];
  const frames = useMemo(
    () => buildMorphFrames(previousState, activeState),
    [previousState, activeState],
  );

  const progress = useSharedValue(1);
  const drawOn = activeState === 'loading' && gate.allowLogoMotion;
  const draw = useSharedValue(1);
  useEffect(() => {
    if (!gate.allowLogoMotion || config.duration === 0 || previousState === activeState) {
      progress.value = 1;
      draw.value = 1;
      return;
    }
    progress.value = 0;
    progress.value = withTiming(1, {
      duration: config.duration * 1000,
      easing: Easing.out(Easing.cubic),
    });
    if (activeState === 'loading') {
      draw.value = 0;
      draw.value = withTiming(1, { duration: config.duration * 1000, easing: Easing.inOut(Easing.quad) });
    } else {
      draw.value = 1;
    }
  }, [activeState, previousState, config.duration, gate.allowLogoMotion, progress, draw]);

  const animatedProps = useAnimatedProps(() => {
    const index = Math.min(
      frames.length - 1,
      Math.max(0, Math.round(progress.value * (frames.length - 1))),
    );
    return { d: frames[index], strokeDashoffset: 1200 * (1 - draw.value) };
  });

  const showBars = config.barsBehavior !== 'hidden';
  const barOpacity = config.barsTargetOpacity;
  const withWordmark = WORDMARK_VARIANTS.includes(variant);
  const stacked = variant === 'primary-stacked';
  const markWidth = withWordmark ? size * 0.46 : size;
  const markHeight = markWidth * (150 / 280);
  const wordmarkSize = withWordmark ? size * 0.26 : 0;
  const markColor = palette.primary;
  const accentColor = palette.accent;

  const mark = (
    <Svg width={markWidth} height={markHeight} viewBox="0 0 280 150">
      {showBars &&
        BAR_PATHS.map((d, i) => (
          <Path
            key={i}
            testID="spargs-bar"
            d={d}
            fill={accentColor}
            opacity={barOpacity}
            accessible={false}
          />
        ))}
      <AnimatedPath
        testID="spargs-mark"
        animatedProps={animatedProps}
        fill={markColor}
        accessible={false}
        stroke={drawOn ? markColor : undefined}
        strokeWidth={drawOn ? 2 : undefined}
        strokeDasharray={drawOn ? '1200' : undefined}
      />
    </Svg>
  );

  return (
    <View
      testID={`spargs-logo-${activeState}`}
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : accessibilityLabel ?? 'Spargs'}
      style={{
        flexDirection: stacked ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: stacked ? 'center' : 'flex-start',
      }}
    >
      {stacked && withWordmark ? (
        <>
          {mark}
          <Text
            accessible={false}
            style={{
              color: markColor,
              fontSize: wordmarkSize,
              fontWeight: '800',
              fontFamily: 'serif',
              marginTop: 2,
            }}
          >
            Spargs
          </Text>
        </>
      ) : (
        <>
          {mark}
          {withWordmark ? (
            <View accessible={false} style={{ marginLeft: size * 0.03 }}>
              <Text
                accessible={false}
                style={{
                  color: markColor,
                  fontSize: wordmarkSize,
                  fontWeight: '800',
                  fontFamily: 'serif',
                }}
              >
                Spargs
              </Text>
              {variant === 'sub-brand-lockup' && subBrand ? (
                <Text accessible={false} style={{ color: accentColor, fontSize: wordmarkSize * 0.4, letterSpacing: 2 }}>
                  {subBrand.toUpperCase()}
                </Text>
              ) : null}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
