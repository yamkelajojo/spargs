import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { BAR_PATHS, S_PATH_LENGTH } from '../../brand/geometry';
import { MORPH_TARGETS, type BrandState } from '../../brand/morphs';
import { themeColors, type SpargsTheme, type SpargsVariant } from '../../brand/tokens';
import { useTheme } from '../../theme';
import { fontFamily } from '../../theme/typography';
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
  theme,
  state = 'idle',
  size = 120,
  subBrand,
  accessibilityLabel,
  decorative = false,
}: SpargsLogoProps) {
  const { gate } = useSpargsBrand();
  const appTheme = useTheme();
  const activeState = state;
  const config = MORPH_TARGETS[activeState];
  // The app is dark-first: the navy wordmark disappears on near-black, so the
  // surface-appropriate palette is the default unless a call site overrides it.
  const palette = themeColors[theme ?? (appTheme.name === 'dark' ? 'dark-surface' : 'full-color')];

  const [morph, setMorph] = useState<{ from: BrandState; to: BrandState }>({
    from: activeState,
    to: activeState,
  });
  const frames = useMemo(() => buildMorphFrames(morph.from, morph.to), [morph]);

  const progress = useSharedValue(1);
  const drawOn = activeState === 'loading' && gate.allowLogoMotion;
  const draw = useSharedValue(1);

  // The state whose frames are on screen (or the target of the running morph),
  // plus the newest request received while it runs. A request never restarts
  // the current morph; it replaces the "next" slot and runs when this one ends.
  const shown = useRef<BrandState>(activeState);
  const queued = useRef<BrandState | null>(null);
  const running = useRef(false);
  const startMorphRef = useRef<(next: BrandState) => void>(() => {});

  const handleMorphComplete = useCallback(() => {
    running.current = false;
    const next = queued.current;
    if (next && next !== shown.current) startMorphRef.current(next);
  }, []);

  startMorphRef.current = useCallback(
    (next: BrandState) => {
      const from = shown.current;
      shown.current = next;
      running.current = true;
      queued.current = null;
      setMorph({ from, to: next });

      const duration = MORPH_TARGETS[next].duration * 1000;
      progress.value = 0;
      progress.value = withTiming(
        1,
        { duration, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) runOnJS(handleMorphComplete)();
        },
      );

      if (next === 'loading') {
        draw.value = 0;
        draw.value = withTiming(1, { duration, easing: Easing.inOut(Easing.quad) });
      } else {
        draw.value = 1;
      }
    },
    [draw, handleMorphComplete, progress],
  );

  useEffect(() => {
    // Reduced motion / low-end devices, and states designed to snap, always
    // land instantly instead of animating.
    if (!gate.allowLogoMotion || config.duration === 0) {
      // Idempotent: shared values are not React state, and re-setting the same
      // frames on every effect run would loop forever under unstable deps.
      const alreadySnapped =
        shown.current === activeState && !running.current && queued.current === null;
      queued.current = null;
      running.current = false;
      shown.current = activeState;
      progress.value = 1;
      draw.value = 1;
      if (!alreadySnapped) setMorph({ from: activeState, to: activeState });
      return;
    }

    if (running.current) {
      queued.current = activeState;
      return;
    }
    if (shown.current === activeState) return;
    startMorphRef.current(activeState);
  }, [activeState, config.duration, draw, gate.allowLogoMotion, progress]);

  const animatedProps = useAnimatedProps(() => {
    const index = Math.min(
      frames.length - 1,
      Math.max(0, Math.round(progress.value * (frames.length - 1))),
    );
    return { d: frames[index], strokeDashoffset: S_PATH_LENGTH * (1 - draw.value) };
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
        strokeDasharray={drawOn ? String(S_PATH_LENGTH) : undefined}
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
              fontWeight: '700',
              fontFamily: fontFamily.bold,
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
                  fontWeight: '700',
                  fontFamily: fontFamily.bold,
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
