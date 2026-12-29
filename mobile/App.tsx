import { useEffect, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { queryClient } from './src/lib/queryKeys';
import { ThemeProvider, useTheme } from './src/theme';
import { useThemePreference } from './src/stores/themePreference';
import { ToastProvider } from './src/components/shared/GlassToast';
import { useMotionPreferences } from './src/stores/motionPreferences';
import { useSession } from './src/stores/session';
import { useDeliveryStore } from './src/stores/deliveryStore';
import { setUnauthorizedHandler, syncCart } from './src/lib/apiClient';
import { useCart } from './src/features/cart/store';
import { serverCartItems } from './src/features/cart/model';
import { performCartSync, getGlobalSyncRef } from './src/lib/cartSync';
import { RootNavigator } from './src/navigation/RootNavigator';
// Register TaskManager callbacks at bundle load so native background launches
// can resolve the rider location task before any React components mount.
import './src/features/rider/riderLocationTask';
import { SpargsBrandProvider } from './src/components/brand/SpargsBrandProvider';
import { SplashMark } from './src/components/brand/SplashMark';
import { brandTokens } from './src/brand/tokens';
import { linking } from './src/navigation/linking';
import { ErrorBoundary } from './src/components/shared/ErrorBoundary';
import type { RootStackParamList } from './src/navigation/types';
import { TamaguiProvider } from 'tamagui';
import config from './tamagui.config';
import type { ServerMergeResult } from './src/features/cart/model';
import { View, StyleSheet, Appearance } from 'react-native';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

function ThemeStatusBar() {
  const theme = useTheme();
  return <StatusBar style={theme.name === 'dark' ? 'light' : 'dark'} />;
}

// Wrap console.error to catch all errors in Metro logs
if (__DEV__) {
  const originalConsoleError = console.error;
  console.error = (...args) => {
    originalConsoleError.apply(console, ['[CONSOLE.ERROR]', ...args]);
  };
  const originalConsoleWarn = console.warn;
  console.warn = (...args) => {
    originalConsoleWarn.apply(console, ['[CONSOLE.WARN]', ...args]);
  };
}

// Font loading wrapper - keeps hook order stable in main App
function FontLoader({ children }: { children: React.ReactNode }) {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular: require('@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf'),
    Inter_500Medium: require('@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf'),
    Inter_600SemiBold: require('@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf'),
    Inter_700Bold: require('@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf'),
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.loadingContainer}>
        <SplashMark size={140} tone="dark-surface" showWordmark={false} />
      </View>
    );
  }

  if (fontError) {
    console.warn('[fonts] Failed to load custom fonts:', fontError);
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: brandTokens.colors.darkSurface,
  },
});

export default function App() {
  const sessionStatus = useSession((s) => s.status);
  const resolvedTheme = useThemePreference((s) => s.resolved);
  const themePreference = useThemePreference((s) => s.preference);
  // Shared with AuthScreen's post-login sync. A local ref here let both
  // entry points sync the same draft, and the server's summing merge doubled
  // every quantity.
  const cartSyncRef = getGlobalSyncRef();

  useEffect(() => {
    void useThemePreference.getState().init();
  }, []);

  useEffect(() => {
    // Native chrome (keyboard, alerts, pickers) must follow the in-app theme,
    // but 'auto' is essential while following the system: Android persists a
    // per-app night-mode override, and Appearance.getColorScheme() would then
    // report our own override back on the next launch, locking the app into
    // the previous theme instead of the OS one.
    Appearance.setColorScheme(themePreference === 'system' ? 'auto' : resolvedTheme);
  }, [resolvedTheme, themePreference]);

  useEffect(() => {
    if (sessionStatus === 'guest') {
      cartSyncRef.current = false;
      return;
    }
    if (sessionStatus !== 'authenticated' || cartSyncRef.current) return;
    
    let cancelled = false;
    void performCartSync(cartSyncRef, {
      syncCart,
      getLocalCart: () => useCart.getState().items,
      getUserId: () => useSession.getState().user?.id ?? null,
      getMergedOwnerId: () => useCart.getState().mergedForUserId,
      markMerged: (id) => useCart.getState().markMerged(id),
      pullServerCart: (response) => {
        if (!cancelled) useCart.getState().syncFromServer(serverCartItems(response));
      },
      setCart: (items, response): ServerMergeResult => {
        if (!cancelled) {
          return useCart.getState().mergeLocalOntoServer(items, response);
        }
        return { items: [], droppedCount: 0 };
      },
    }).catch(() => {
      // Sync is best-effort; keep local draft if server unreachable.
      if (!cancelled) cartSyncRef.current = false;
    });
    
    return () => {
      cancelled = true;
    };
  }, [sessionStatus]);

  useEffect(() => {
    void useMotionPreferences.getState().init();
    return () => {
      useMotionPreferences.getState().dispose();
    };
  }, []);

  useEffect(() => {
    void useSession.getState().boot().catch(() => {
      void useSession.getState().signOut();
    });
    void useDeliveryStore.getState().loadStores().catch((e: unknown) => {
      console.warn('[delivery] failed to load stores:', e);
    });

    setUnauthorizedHandler(() => {
      void useSession.getState().signOut();
    });
  }, []);

  return (
    <FontLoader>
      <TamaguiProvider config={config} defaultTheme={resolvedTheme}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <SafeAreaProvider>
            <ThemeProvider forcedTheme={resolvedTheme}>
              <SpargsBrandProvider>
                <ToastProvider>
                  <QueryClientProvider client={queryClient}>
                      <NavigationContainer ref={navigationRef} linking={linking}>
                        <ThemeStatusBar />
                        <ErrorBoundary>
                          <RootNavigator />
                        </ErrorBoundary>
                      </NavigationContainer>
                  </QueryClientProvider>
                </ToastProvider>
              </SpargsBrandProvider>
            </ThemeProvider>
          </SafeAreaProvider>
        </GestureHandlerRootView>
      </TamaguiProvider>
    </FontLoader>
  );
}
