import { useEffect, useRef, useState } from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSession } from '../stores/session';
import { useNavigationSignal } from '../stores/navigationSignal';
import { storage, STORAGE_KEYS } from '../lib/storage';
import { SplashScreen } from '../features/onboarding/SplashScreen';
import { OnboardingScreen } from '../features/onboarding/OnboardingScreen';
import { StorePickerScreen } from '../features/store/StorePickerScreen';
import { AuthScreen } from '../features/auth/AuthScreen';
import { CheckoutScreen } from '../features/checkout/CheckoutScreen';
import { OrderPlacedScreen } from '../features/orders/OrderPlacedScreen';
import { OrderDetailScreen } from '../features/orders/OrderDetailScreen';
import { ProductDetailScreen } from '../features/product/ProductDetailScreen';
import { SearchScreen } from '../features/search/SearchScreen';
import { SaleDetailScreen } from '../features/catalog/SaleDetailScreen';
import { RiderHomeScreen } from '../features/rider/RiderHomeScreen';
import { RiderOrderDetailScreen } from '../features/rider/RiderOrderDetailScreen';
import { RiderNavigationScreen } from '../features/rider/RiderNavigationScreen';
import { RiderLocationGate } from '../features/rider/RiderLocationGate';
import { RiderProfileScreen } from '../features/rider/RiderProfileScreen';
import { RiderHistoryScreen } from '../features/rider/RiderHistoryScreen';
import { RouteExplorerScreen } from '../features/route-explorer/RouteExplorerScreen';
import { CustomerTabs } from './CustomerTabs';
import { FuelScreen } from '../features/fuel/FuelScreen';
import type { RootStackParamList } from './types';
import { dark } from '../theme/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * The splash animation runs for ~1.5s; keep the splash up long enough for the
 * choreography to read even when session restore finishes instantly.
 */
const MIN_SPLASH_MS = 1500;

export function RootNavigator() {
  const status = useSession((s) => s.status);
  const user = useSession((s) => s.user);
  const signal = useNavigationSignal((s) => s.v);
  const [onboardingSeen, setOnboardingSeen] = useState<boolean | undefined>(undefined);
  // Only gates the cold-start boot splash. Mounts that are already resolved
  // (e.g. tests, hot reloads) render immediately.
  const [bootSplashElapsed, setBootSplashElapsed] = useState(status !== 'boot');
  const prevBranch = useRef<string | null>(null);

  useEffect(() => {
    // Deliberately not keyed on `status`: a fast session restore must not
    // cancel the floor timer, or the splash would never be dismissed.
    if (bootSplashElapsed) return;
    const timer = setTimeout(() => setBootSplashElapsed(true), MIN_SPLASH_MS);
    return () => clearTimeout(timer);
  }, [bootSplashElapsed]);

  useEffect(() => {
    if (status === 'guest') {
      storage.get<boolean>(STORAGE_KEYS.onboardingSeen).then((seen) => setOnboardingSeen(seen === true));
    }
  }, [status, signal]);

  // Spargs has no entry age gate (spec §4). Registration still validates DOB.
  if (status === 'boot' || !bootSplashElapsed) {
    return <SplashScreen />;
  }

  // Show splash while resolving onboarding state for guests
  if (status === 'guest' && onboardingSeen === undefined) {
    return <SplashScreen />;
  }

  const isRider = user?.role === 'rider';
  const showOnboarding = status === 'guest' && onboardingSeen !== true;
  const branch = showOnboarding ? 'onboarding' : isRider ? 'rider' : 'customer';
  const navigatorKey = `${branch}-${signal}`;

  // Keep prev branch in sync for potential analytics/deep-link handling
  prevBranch.current = branch;

  // Built outside the returned fragment so the location gate is a sibling of
  // the navigator (never a screen child) and keeps the original indentation.
  const stackNavigator = (
    <Stack.Navigator
      key={navigatorKey}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        animationDuration: 280,
        animationTypeForReplace: 'push',
        gestureEnabled: true,
        fullScreenGestureEnabled: true,
        contentStyle: { backgroundColor: dark.background.primary },
      }}
    >
      {showOnboarding ? (
        <>
          <Stack.Screen
            name="Onboarding"
            component={OnboardingScreen}
            options={{
              animation: 'fade',
              animationDuration: 320,
              gestureEnabled: false,
            }}
          />
          <Stack.Screen
            name="Auth"
            component={AuthScreen}
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
              animationDuration: 340,
              gestureEnabled: true,
            }}
          />
        </>
      ) : isRider ? (
        <>
          <Stack.Screen name="RiderHome" component={RiderHomeScreen} options={{ animation: 'fade', animationDuration: 280 }} />
          <Stack.Screen name="RiderOrderDetail" component={RiderOrderDetailScreen} />
          <Stack.Screen
            name="RiderNavigation"
            component={RiderNavigationScreen}
            options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
          />
          <Stack.Screen name="RiderProfile" component={RiderProfileScreen} />
          <Stack.Screen name="RiderHistory" component={RiderHistoryScreen} />
          <Stack.Screen
            name="RouteExplorer"
            component={RouteExplorerScreen}
            options={{
              animation: 'slide_from_bottom',
              animationDuration: 320,
              presentation: 'modal',
            }}
          />
        </>
      ) : (
        <>
          <Stack.Screen name="Tabs" component={CustomerTabs} options={{ animation: 'fade', animationDuration: 260 }} />
          <Stack.Screen name="Fuel" component={FuelScreen} />
          <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
          <Stack.Screen name="Search" component={SearchScreen} options={{ animation: 'fade_from_bottom', animationDuration: 280 }} />
          <Stack.Screen
            name="SaleDetail"
            component={SaleDetailScreen}
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
              animationDuration: 340,
            }}
          />
          <Stack.Screen
            name="Auth"
            component={AuthScreen}
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
              animationDuration: 340,
            }}
          />
          <Stack.Screen
            name="StorePicker"
            component={StorePickerScreen}
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
              animationDuration: 340,
            }}
          />
          <Stack.Screen
            name="Checkout"
            component={CheckoutScreen}
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
              animationDuration: 340,
            }}
          />
          <Stack.Screen
            name="OrderPlaced"
            component={OrderPlacedScreen}
            options={{
              gestureEnabled: false,
              animation: 'fade',
              animationDuration: 400,
            }}
          />
          <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
          <Stack.Screen
            name="RouteExplorer"
            component={RouteExplorerScreen}
            options={{
              animation: 'slide_from_bottom',
              animationDuration: 320,
              presentation: 'modal',
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );

  return (
    <>
      {branch === 'rider' ? <RiderLocationGate /> : null}
      {stackNavigator}
    </>
  );
}
