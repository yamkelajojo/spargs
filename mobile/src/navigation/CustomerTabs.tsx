import { useEffect, useRef, useState, useCallback } from 'react';
import { View, StyleSheet } from 'react-native';
import PagerView from 'react-native-pager-view';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../theme';
import { useCart } from '../features/cart/store';
import { cartRules } from '../features/cart/model';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSharedValue } from 'react-native-reanimated';
import Animated, { useAnimatedStyle, interpolate, Extrapolation } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { useReducedMotion } from '../components/shared/useReducedMotion';
import { HomeScreen } from '../features/home/HomeScreen';
import { BrowseScreen } from '../features/catalog/BrowseScreen';
import { FavoritesScreen } from '../features/favorites/FavoritesScreen';
import { CartScreen } from '../features/cart/CartScreen';
import { AccountScreen } from '../features/account/AccountScreen';
import { AnimatedTabBar } from './AnimatedTabBar';
import { TabScreenWrapper } from './TabScreenWrapper';
import { haptic } from '../lib/haptics';
import type { CustomerTabParamList, RootStackParamList } from './types';

const TAB_COMPONENTS = [HomeScreen, BrowseScreen, FavoritesScreen, CartScreen, AccountScreen] as const;
const TAB_ORDER: (keyof CustomerTabParamList)[] = ['Home', 'Browse', 'Favorites', 'Cart', 'Account'];

/**
 * CustomerTabs — the 5-tab pager.
 *
 * The native PagerView does the swipe. The only shared values are
 * scroll position/offset, fed solely to the tab bar's sliding indicator
 * (UI-thread-only usage, never read from JS render). Tab content is a
 * plain, static page — no entrance animations, no motion blur.
 */
export function CustomerTabs() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const items = useCart((s) => s.items);
  const count = cartRules.totalQuantity(items);
  const route = useRoute();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const pagerRef = useRef<PagerView>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const requested = route.params as
    | { screen?: keyof CustomerTabParamList; params?: { category?: string } }
    | undefined;
  const requestedScreen = requested?.screen;
  const requestedCategory = requested?.params?.category;

  // `navigate('Tabs', { screen, params })` and deep links (spargs://cart)
  // address the pager through route params. Apply them to the pager, then
  // flatten the nested params onto the route so the page (which shares this
  // route) can read them, and clear the selector so it does not re-apply.
  useEffect(() => {
    if (!requestedScreen) return;
    const index = TAB_ORDER.indexOf(requestedScreen);
    if (index >= 0) {
      pagerRef.current?.setPage(index);
      setActiveIndex(index);
    }
    navigation.setParams({
      screen: undefined,
      params: undefined,
      ...(requestedCategory ? { category: requestedCategory } : {}),
    });
  }, [requestedScreen, requestedCategory, navigation]);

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
