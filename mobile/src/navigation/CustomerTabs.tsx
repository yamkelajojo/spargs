import { useRef, useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import PagerView from 'react-native-pager-view';
import { useTheme } from '../theme';
import { useCart } from '../features/cart/store';
// REMOVED cartRules (replaced by Spargs service group logic)
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedValue } from 'react-native-reanimated';
import Animated, { useAnimatedStyle, interpolate, Extrapolation } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useReducedMotion } from '../components/shared/useReducedMotion';
// Spargs Service Tabs
import { HomeScreen } from '../features/home/HomeScreen'; // Groceries
import { ExpressScreen } from '../features/express/ExpressScreen'; // Express
import { NxibaScreen } from '../features/nxiba/NxibaScreen'; // Nxiba
import { FuelScreen } from '../features/fuel/FuelScreen'; // Fuel (Petrol/Diesel/Paraffin)
import { HomewareScreen } from '../features/homeware/HomewareScreen'; // Homeware
import { AnimatedTabBar } from './AnimatedTabBar';
import { TabScreenWrapper } from './TabScreenWrapper';
import { haptic } from '../lib/haptics';

// Spargs 5-service tabs (Phase 3)
const TAB_COMPONENTS = [HomeScreen, ExpressScreen, NxibaScreen, FuelScreen, HomewareScreen] as const;
const TAB_LABELS = ['Groceries', 'Express', 'Nxiba', 'Fuel', 'Homeware'] as const;

/**
 * CustomerTabs — the 5-tab pager for Spargs services.
 */
export function CustomerTabs() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const cartState = useCart((s) => ({ items: s.items, group: s.group, count: s.itemCount }));
  const count = cartState.count;

  const pagerRef = useRef<PagerView>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Shared values for the tab bar indicator only — UI thread.
  const scrollPosition = useSharedValue(0);
  const scrollOffset = useSharedValue(0);

  const tabBarHeight = 46 + insets.bottom;

  const swipeBlurStyle = useAnimatedStyle(() => ({
    opacity: reduceMotion ? 0 : interpolate(Math.abs(scrollOffset.value), [0, 0.18, 0.65], [0, 0.18, 0.42], Extrapolation.CLAMP),
  }), [reduceMotion]);

  const handleTabPress = useCallback(
    (index: number) => {
      if (index === activeIndex) return;
      pagerRef.current?.setPage(index);
    },
    [activeIndex],
  );

  const onPageScroll = useCallback(
    (e: { nativeEvent: { position: number; offset: number } }) => {
      scrollPosition.value = e.nativeEvent.position;
      scrollOffset.value = e.nativeEvent.offset;
    },
    [scrollPosition, scrollOffset],
  );

  const onPageSelected = useCallback(
    (e: { nativeEvent: { position: number } }) => {
      const newIndex = e.nativeEvent.position;
      setActiveIndex((prev) => {
        if (prev !== newIndex) {
          haptic.selection();
        }
        return newIndex;
      });
    },
    [],
  );

  // Fallback for test environments where PagerView might not be fully available
  const isPagerAvailable = typeof PagerView !== 'undefined';

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background.primary }]}>
      <View style={styles.pagerContainer}>
        {isPagerAvailable ? (
          <PagerView
            ref={pagerRef}
            style={styles.pager}
            initialPage={0}
            offscreenPageLimit={1}
            overdrag={false}
            scrollEnabled={true}
            onPageScroll={onPageScroll}
            onPageSelected={onPageSelected}
          >
            {TAB_COMPONENTS.map((Component, index) => (
              <View key={String(index)} style={styles.page} collapsable={false}>
                <TabScreenWrapper
                  isActive={activeIndex === index}
                  index={index}
                  activeIndex={activeIndex}
                >
                  <Component />
                </TabScreenWrapper>
              </View>
            ))}
          </PagerView>
        ) : (
          // Fallback for test environment
          <View style={styles.page}>
            {(() => {
              const Component = TAB_COMPONENTS[activeIndex];
              return <Component />;
            })()}
          </View>
        )}
        <Animated.View pointerEvents="none" style={[styles.swipeBlur, swipeBlurStyle]}>
          <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
        </Animated.View>
      </View>

      <AnimatedTabBar
        activeIndex={activeIndex}
        scrollPosition={scrollPosition}
        scrollOffset={scrollOffset}
        onTabPress={handleTabPress}
        cartCount={count}
        tabBarHeight={tabBarHeight}
        labels={TAB_LABELS} // Pass labels for Spargs services
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pagerContainer: {
    flex: 1,
  },
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  swipeBlur: {
    ...StyleSheet.absoluteFill,
    zIndex: 5,
  },
});
