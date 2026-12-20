import { ReactNode, createContext, useContext, useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay } from 'react-native-reanimated';
import { useReducedMotion } from '../components/shared/useReducedMotion';

interface TabTransitionContextValue {
  isActive: boolean;
  direction: number;
  activeIndex: number;
  index: number;
}

/**
 * Context so inner components can read pager activation state if they
 * ever need it (no motion is derived from it anymore).
 */
export const TabTransitionContext = createContext<TabTransitionContextValue>({
  isActive: false,
  direction: 0,
  activeIndex: 0,
  index: 0,
});

export function useTabTransition() {
  return useContext(TabTransitionContext);
}

interface TabScreenWrapperProps {
  children: ReactNode;
  isActive: boolean;
  index: number;
  activeIndex: number;
}

/**
 * TabScreenWrapper — plain pager page container.
 *
 * No transforms, no blur, no parallax: the native PagerView handles the
 * swipe and everything else is static. This is deliberate — animated
 * wrappers around full screens were a crash source on device.
 */
export function TabScreenWrapper({ children, isActive, index, activeIndex }: TabScreenWrapperProps) {
  const reduceMotion = useReducedMotion();
  const previousActiveIndex = useRef(activeIndex);
  const opacity = useSharedValue(1);
  const translateX = useSharedValue(0);

  useEffect(() => {
    const direction = activeIndex >= previousActiveIndex.current ? 1 : -1;
    previousActiveIndex.current = activeIndex;
    if (!isActive) return;
    if (reduceMotion) {
      opacity.value = 1;
      translateX.value = 0;
      return;
    }
    opacity.value = 0.94;
    translateX.value = direction * 5;
    opacity.value = withDelay(36, withTiming(1, { duration: 150 }));
    translateX.value = withDelay(36, withTiming(0, { duration: 170 }));
  }, [activeIndex, index, isActive, opacity, reduceMotion, translateX]);

  const contentStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <TabTransitionContext.Provider
      value={{ isActive, direction: 0, activeIndex, index }}
    >
      <Animated.View style={[{ flex: 1 }, contentStyle]}>{children}</Animated.View>
    </TabTransitionContext.Provider>
  );
}
