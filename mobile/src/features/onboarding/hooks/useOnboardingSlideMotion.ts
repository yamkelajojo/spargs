import { useAnimatedReaction, useAnimatedStyle, useSharedValue, interpolate, withSpring, Extrapolate } from 'react-native-reanimated';
import { onboardingMotionSpec } from '../../../theme/motion';

const PHASE_OFF = 0;
const PHASE_ON = 1;

/**
 * Pager-level motion state: one shared value for the scroll position and one
 * for the active page. Slides react to the active page individually, so no
 * hook ever runs inside a loop.
 */
export const useOnboardingPagerMotion = ({ screenWidth }: { screenWidth: number }) => {
  const pagerOffsetX = useSharedValue(0);
  const activeIndex = useSharedValue(0);

  const bindPagerScroll = (e: { nativeEvent: { position?: number; offset?: number } }) => {
    const { position = 0, offset = 0 } = e.nativeEvent || {};
    pagerOffsetX.value = (position + offset) * screenWidth;
  };

  const activateSlide = (index: number) => {
    activeIndex.value = index;
  };

  return { pagerOffsetX, activeIndex, bindPagerScroll, activateSlide };
};

/**
 * Per-slide styles. Call once from a slide component's top level
 * (OnboardingSlide): hooks must never run inside the pager's map.
 */
export const useOnboardingSlideStyles = ({
  index,
  screenWidth,
  pagerOffsetX,
  activeIndex,
}: {
  index: number;
  screenWidth: number;
  pagerOffsetX: { value: number };
  activeIndex: { value: number };
}) => {
  // The pager starts on page 0, so the first slide begins fully visible.
  const phase = useSharedValue(index === 0 ? PHASE_ON : PHASE_OFF);

  useAnimatedReaction(
    () => activeIndex.value,
    (current) => {
      phase.value = withSpring(
        current === index ? PHASE_ON : PHASE_OFF,
        current === index ? onboardingMotionSpec.enterSpring : onboardingMotionSpec.exitSpring
      );
    },
    [index]
  );

  const imageStyle = useAnimatedStyle(() => {
    const center = index * screenWidth;
    const translateX = interpolate(
      pagerOffsetX.value,
      [center - screenWidth, center, center + screenWidth],
      [-screenWidth * 0.12, 0, screenWidth * 0.12],
      Extrapolate.CLAMP
    );
    const scale = interpolate(
      pagerOffsetX.value,
      [center - screenWidth, center, center + screenWidth],
      [0.94, 1, 0.94],
      Extrapolate.CLAMP
    );
    const currentPhase = phase.value;
    return {
      opacity: interpolate(
        currentPhase,
        [onboardingMotionSpec.phaseOffsets.image, 1],
        [0, 1],
        Extrapolate.CLAMP
      ),
      transform: [{ translateX }, { scale }],
    };
  });

  const badgeStyle = useAnimatedStyle(() => {
    const currentPhase = phase.value;
    return {
      opacity: interpolate(
        currentPhase,
        [onboardingMotionSpec.phaseOffsets.badge, 1],
        [0, 1],
        Extrapolate.CLAMP
      ),
      transform: [
        {
          translateY: interpolate(
            currentPhase,
            [onboardingMotionSpec.phaseOffsets.badge, 1],
            [14, 0],
            Extrapolate.CLAMP
          ),
        },
      ],
    };
  });

  const titleStyle = useAnimatedStyle(() => {
    const currentPhase = phase.value;
    return {
      opacity: interpolate(
        currentPhase,
        [onboardingMotionSpec.phaseOffsets.title, 1],
        [0, 1],
        Extrapolate.CLAMP
      ),
      transform: [
        {
          translateY: interpolate(
            currentPhase,
            [onboardingMotionSpec.phaseOffsets.title, 1],
            [18, 0],
            Extrapolate.CLAMP
          ),
        },
      ],
    };
  });

  const subtitleStyle = useAnimatedStyle(() => {
    const currentPhase = phase.value;
    return {
      opacity: interpolate(
        currentPhase,
        [onboardingMotionSpec.phaseOffsets.subtitle, 1],
        [0, 1],
        Extrapolate.CLAMP
      ),
      transform: [
        {
          translateY: interpolate(
            currentPhase,
            [onboardingMotionSpec.phaseOffsets.subtitle, 1],
            [12, 0],
            Extrapolate.CLAMP
          ),
        },
      ],
    };
  });

  return { imageStyle, badgeStyle, titleStyle, subtitleStyle };
};
