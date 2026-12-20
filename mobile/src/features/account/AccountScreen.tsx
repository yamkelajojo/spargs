import React from 'react';
import { View, Text, ScrollView, TextInput, Image, type StyleProp, type ViewStyle } from 'react-native';
import Constants from 'expo-constants';
import { LogOut, Package, Settings, ChevronDown, ChevronUp, MapPin } from '../../components/shared/AppIcons';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { brand } from '../../theme/colors';
import { textStyle, fontWeight } from '../../theme/typography';
import { spacing, semanticSpacing, semanticRadius } from '../../theme/spacing';
import { useSession } from '../../stores/session';
import { useThemePreference, type ThemePreference } from '../../stores/themePreference';
import { useQuery } from '@tanstack/react-query';
import { fetchOrders } from '../../lib/apiClient';
import { queryKeys } from '../../lib/queryKeys';
import { formatZar } from '../../lib/currency';
import { formatDate } from '../../lib/formatters';
import { mediaUri } from '../../lib/media';
import { TactilePressable } from '../../components/shared/TactilePressable';
import { EmptyState } from '../../components/shared/EmptyState';
import { AddressesSection } from './AddressesSection';
import { SpargsLogo } from '../../components/brand/SpargsLogo';
import { useTopSafeArea } from '../../components/shared/ScreenHeader';
import { SectionHeader } from '../../components/shared/SectionHeader';
import { copy } from '../../lib/strings';
import { useToast } from '../../components/shared/GlassToast';
import type { RootStackParamList } from '../../navigation/types';
import { getApiBaseUrl, setApiBaseUrl, resetApiClient } from '../../lib/apiClient';
import { storage, STORAGE_KEYS } from '../../lib/storage';
import { ORDER_STATUS_LABEL as STATUS_LABEL } from '../../lib/status';
import { FadeSlideIn } from '../../components/shared/FadeSlideIn';

function getLocalIp(): string {
  // Auto-detect the Metro bundler host so the suggested URL works on any network.
  try {
    const candidates: (string | undefined)[] = [
      (Constants as any).expoConfig?.hostUri,
      (Constants as any).expoConfig?.extra?.hostUri,
      (Constants as any).manifest2?.extra?.expoGo?.debuggerHost,
      (Constants as any).manifest2?.extra?.expoGo?.developer?.host,
      (Constants as any).manifest?.hostUri,
    ];
    for (const raw of candidates) {
      if (!raw) continue;
      const host = String(raw).includes('://') ? new URL(raw).hostname : String(raw).split(':')[0];
      if (host && host !== 'localhost' && host !== '127.0.0.1' && host.includes('.')) return host;
    }
  } catch {}
  return '';
}

/**
 * AccountScreen — a single scrollable page.
 *
 * The whole screen lives in one ScrollView so every section (including the
 * Developer Settings row at the bottom) is always reachable, no matter how
 * many orders you have.
 */
const THEME_OPTIONS: ThemePreference[] = ['system', 'light', 'dark'];

export function AccountScreen() {
  const theme = useTheme();
  const themePreference = useThemePreference((s) => s.preference);
  const setThemePreference = useThemePreference((s) => s.setPreference);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useSession((s) => s.user);
  const status = useSession((s) => s.status);
  const signOut = useSession((s) => s.signOut);
  const toast = useToast();
  const topInset = useTopSafeArea(semanticSpacing.sm);

  const { data: orders = [] } = useQuery({
    queryKey: queryKeys.orders,
    queryFn: fetchOrders,
    enabled: status === 'authenticated',
    staleTime: 0,
    refetchOnMount: true,
  });

  const name = user?.name ?? 'Guest';
  const initial = name?.[0]?.toUpperCase() ?? '?';
  const [devExpanded, setDevExpanded] = React.useState(false);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background.primary }}
      contentContainerStyle={{ paddingBottom: spacing.xxl }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Profile header */}
      <View style={{ paddingTop: topInset, paddingHorizontal: semanticSpacing.screenPadding, alignItems: 'center', gap: semanticSpacing.sm }}>
        <FadeSlideIn delay={60}>
          <SpargsLogo variant="horizontal-compact" size={96} />
        </FadeSlideIn>
        <FadeSlideIn delay={100}>
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: theme.colors.surface.elevated,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: theme.colors.border.subtle,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.06,
              shadowRadius: 12,
              elevation: 2,
            }}
          >
            <Text style={{ fontSize: 34, fontWeight: fontWeight.black, color: theme.colors.accent.foreground, letterSpacing: -1 }}>{initial}</Text>
          </View>
        </FadeSlideIn>
        <FadeSlideIn delay={140}>
          <Text style={{ ...textStyle.h2, fontWeight: fontWeight.bold, color: theme.colors.text.primary, textAlign: 'center', letterSpacing: -0.3 }}>{name}</Text>
          {user?.email ? (
            <Text style={{ ...textStyle.caption, color: theme.colors.text.secondary, textAlign: 'center', marginTop: 2 }}>{user.email}</Text>
          ) : null}
        </FadeSlideIn>
      </View>

      {/* Sign in / sign out */}
      <FadeSlideIn delay={180}>
        <View style={{ paddingHorizontal: semanticSpacing.screenPadding, paddingTop: semanticSpacing.md }}>
          {status === 'authenticated' ? (
            <TactilePressable
              onPress={async () => {
                await signOut();
                toast.show('Signed out');
              }}
              haptic="tap"
              accessibilityLabel="Sign out"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                backgroundColor: theme.colors.surface.primary,
                borderRadius: semanticRadius.buttonPill,
                paddingVertical: 12,
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
              }}
            >
              <LogOut size={16} color={theme.colors.text.secondary} strokeWidth={2} />
              <Text style={{ color: theme.colors.text.secondary, fontWeight: fontWeight.semibold, fontSize: 13, letterSpacing: 0.2 }}>Sign out</Text>
            </TactilePressable>
          ) : (
            <TactilePressable
              onPress={() => navigation.navigate('Auth')}
              haptic="commit"
              style={{
                backgroundColor: theme.colors.text.primary,
                borderRadius: semanticRadius.buttonPill,
                paddingVertical: 14,
                alignItems: 'center',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.15,
                shadowRadius: 8,
                elevation: 2,
              }}
            >
              <Text style={{ color: theme.colors.text.inverse, fontWeight: fontWeight.bold, letterSpacing: 0.3, fontSize: 13, textTransform: 'uppercase' }}>Sign in</Text>
            </TactilePressable>
          )}
        </View>
      </FadeSlideIn>

      {/* Addresses */}
      <FadeSlideIn delay={240}>
        <View style={{ marginTop: semanticSpacing.xl }}>
          <SectionHeader
            title="Addresses"
            icon={<MapPin size={14} color={theme.colors.text.secondary} />}
          />
          <AddressesSection />
        </View>
      </FadeSlideIn>

      {/* Orders */}
      <FadeSlideIn delay={280}>
        <View style={{ marginTop: semanticSpacing.xl }}>
          <SectionHeader
            title="Orders"
            icon={<Package size={14} color={theme.colors.text.secondary} />}
            trailing={
              orders.length > 0 ? (
                <View style={{ backgroundColor: theme.colors.accent.soft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: theme.colors.accent.foreground }}>{orders.length}</Text>
                </View>
              ) : undefined
            }
          />
          {status !== 'authenticated' ? (
            <EmptyInView>
              <EmptyState icon={Package} title="Sign in to see your orders" caption="Your order history lives in your account." />
            </EmptyInView>
          ) : orders.length === 0 ? (
            <EmptyInView>
              <EmptyState icon={Package} title={copy.orders.emptyTitle} caption={copy.orders.emptyBody} />
            </EmptyInView>
          ) : (
            <View style={{ paddingHorizontal: semanticSpacing.screenPadding, gap: semanticSpacing.sm }}>
              {orders.map((order) => (
                <OrderRow
                  key={String(order.id)}
                  order={order}
                  onOpen={() => navigation.navigate('OrderDetail', { orderId: order.id })}
                  theme={theme}
                />
              ))}
            </View>
          )}
        </View>
      </FadeSlideIn>

      {/* Appearance */}
      <FadeSlideIn delay={300}>
        <View style={{ marginTop: semanticSpacing.xl }}>
          <SectionHeader
            title="Appearance"
            icon={<Settings size={14} color={theme.colors.text.secondary} />}
          />
          <View style={{ paddingHorizontal: semanticSpacing.screenPadding }}>
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: theme.colors.surface.elevated,
                borderRadius: 999,
                padding: 3,
                gap: 3,
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
              }}
            >
              {THEME_OPTIONS.map((option) => {
                const active = themePreference === option;
                return (
                  <TactilePressable
                    key={option}
                    onPress={() => {
                      void setThemePreference(option);
                    }}
                    haptic="selection"
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${option} theme`}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      paddingVertical: 9,
                      borderRadius: 999,
                      backgroundColor: active ? theme.colors.accent.primary : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: fontWeight.semibold,
                        letterSpacing: 0.6,
                        textTransform: 'uppercase',
                        color: active ? brand.charcoal : theme.colors.text.secondary,
                      }}
                    >
                      {option}
                    </Text>
                  </TactilePressable>
                );
              })}
            </View>
          </View>
        </View>
      </FadeSlideIn>

      {/* Developer settings — a normal row in the scroll flow, never clipped */}
      {__DEV__ && (
        <FadeSlideIn delay={320}>
          <View style={{ marginTop: semanticSpacing.xl, paddingHorizontal: semanticSpacing.screenPadding }}>
            <TactilePressable
              onPress={() => setDevExpanded(!devExpanded)}
              haptic="tap"
              accessibilityRole="button"
              accessibilityState={{ expanded: devExpanded }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: semanticSpacing.md,
                paddingHorizontal: semanticSpacing.md,
                backgroundColor: theme.colors.surface.primary,
                borderRadius: semanticRadius.card,
                borderWidth: 1,
                borderColor: theme.colors.border.subtle,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: semanticSpacing.sm }}>
                <View style={sectionIconStyle(theme)}>
                  <Settings size={14} color={theme.colors.text.secondary} strokeWidth={2} />
                </View>
                <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, fontSize: 13, letterSpacing: -0.2 }}>Developer Settings</Text>
              </View>
              {devExpanded ? (
                <ChevronUp size={14} color={theme.colors.text.secondary} />
              ) : (
                <ChevronDown size={14} color={theme.colors.text.secondary} />
              )}
            </TactilePressable>
            {devExpanded && (
              <View style={{ marginTop: semanticSpacing.sm }}>
                <DebugSection theme={theme} toast={toast} getLocalIp={getLocalIp} />
              </View>
            )}
          </View>
        </FadeSlideIn>
      )}
    </ScrollView>
  );
}

/** Section icon chip — the shared 28px chip used by SectionHeader. */
function sectionIconStyle(theme: ReturnType<typeof useTheme>): StyleProp<ViewStyle> {
  return {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.surface.elevated,
    borderWidth: 1,
    borderColor: theme.colors.border.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  };
}

/** Gives the shared EmptyState a comfortable height inside the scroll flow. */
function EmptyInView({ children }: { children: React.ReactNode }) {
  return <View style={{ minHeight: 260, justifyContent: 'center' }}>{children}</View>;
}

interface OrderRowProps {
  order: {
    id: number;
    status: string;
    created_at: string;
    total_cents?: number | null;
    items?: unknown[];
  };
  onOpen: () => void;
  theme: ReturnType<typeof useTheme>;
}

/**
 * OrderThumb - small product-image square that cycles through an order's
 * products. Each card keeps its own shuffled list and picks a random 3-6s
 * interval, so cards switch independently. The switch is a subtle
 * blur-like crossfade: fade out, drift in from the right, fade back in.
 * Animates only while the Account screen is focused.
 */
function OrderThumb({ images }: { images: string[] }) {
  const theme = useTheme();
  const isFocused = useIsFocused();
  const [index, setIndex] = React.useState(0);
  const opacity = useSharedValue(1);
  const translateX = useSharedValue(0);

  React.useEffect(() => {
    setIndex(0);
  }, [images.length]);

  React.useEffect(() => {
    if (images.length < 2 || !isFocused) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      timer = setTimeout(() => {
        opacity.value = withTiming(0, { duration: 180 }, (finished) => {
          if (!finished) return;
          runOnJS(setIndex)((i) => (i + 1) % images.length);
          translateX.value = 6;
          opacity.value = withTiming(1, { duration: 240 });
          translateX.value = withTiming(0, { duration: 240 });
        });
        schedule();
      }, 3000 + Math.random() * 3000);
    };
    schedule();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [images.length, isFocused, opacity, translateX]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }],
  }));

  const uri = images[index] ?? images[0];
  return (
    <View
      style={{
        width: 48,
        height: 48,
        borderRadius: semanticRadius.imageFrame,
        overflow: 'hidden',
        backgroundColor: theme.colors.surface.elevated,
        borderWidth: 1,
        borderColor: theme.colors.border.subtle,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {uri ? (
        <Animated.Image
          source={{ uri: mediaUri(uri) }}
          style={[{ width: '100%', height: '100%' }, animatedStyle]}
          resizeMode="cover"
        />
      ) : (
        <Package size={18} color={theme.colors.text.tertiary} />
      )}
    </View>
  );
}

function OrderRow({ order, onOpen, theme }: OrderRowProps) {
  const images = React.useMemo(() => {
    const items = (order.items ?? []) as { product_snapshot?: { image?: string | null } | null }[];
    const urls = items
      .map((item) => item.product_snapshot?.image)
      .filter((url): url is string => typeof url === 'string' && url.length > 0);
    const unique = [...new Set(urls)];
    // Shuffle once per card so different cards cycle different products.
    for (let i = unique.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [unique[i], unique[j]] = [unique[j], unique[i]];
    }
    return unique;
  }, [order.id]);

  return (
    <View
      style={{
        backgroundColor: theme.colors.surface.primary,
        borderRadius: semanticRadius.card,
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: theme.colors.border.subtle,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 0.5,
        overflow: 'hidden',
      }}
    >
      <View style={{ paddingLeft: semanticSpacing.md }}>
        <OrderThumb images={images} />
      </View>
      <TactilePressable onPress={onOpen} haptic="selection" style={{ flex: 1, padding: semanticSpacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, fontSize: 13, letterSpacing: -0.2 }}>Order #{order.id}</Text>
          <Text style={{ fontSize: 11, color: theme.colors.text.secondary }}>{formatDate(order.created_at)}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: semanticSpacing.xs, alignItems: 'center' }}>
          <View style={{ backgroundColor: theme.colors.accent.soft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
            <Text style={{ fontSize: 10, color: theme.colors.accent.foreground, fontWeight: '700', letterSpacing: 0.3, textTransform: 'uppercase' }}>{STATUS_LABEL[order.status] ?? order.status}</Text>
          </View>
          <Text style={{ fontWeight: fontWeight.bold, color: theme.colors.text.primary, fontSize: 13, letterSpacing: -0.2 }}>{formatZar(order.total_cents ?? 0)}</Text>
        </View>
      </TactilePressable>
    </View>
  );
}

function DebugSection({ theme, toast, getLocalIp }: { theme: ReturnType<typeof useTheme>; toast: ReturnType<typeof import('../../components/shared/GlassToast').useToast>; getLocalIp: () => string }) {
  const [apiUrl, setApiUrl] = React.useState('');
  const [testing, setTesting] = React.useState(false);

  React.useEffect(() => {
    getApiBaseUrl().then(setApiUrl);
  }, []);

  const handleSave = async () => {
    if (!apiUrl.trim()) return;
    try {
      setTesting(true);
      await setApiBaseUrl(apiUrl.trim());
      await resetApiClient();
      const api = await (await import('../../lib/apiClient')).getApi();
      await api.get('/stores', {}, false);
      toast.show('API URL saved and connection verified!');
    } catch (e) {
      toast.show('Failed to connect: ' + (e instanceof Error ? e.message : 'Unknown error'));
    } finally {
      setTesting(false);
    }
  };

  const handleReset = async () => {
    try {
      await storage.remove(STORAGE_KEYS.apiBaseUrl);
      await resetApiClient();
      const freshUrl = await getApiBaseUrl();
      setApiUrl(freshUrl);
      toast.show('Reset to default API URL');
    } catch {
      toast.show('Reset failed');
    }
  };

  const localIp = getLocalIp();
  const suggestedUrl = localIp ? `http://${localIp}:8000/api` : 'http://<your-machine-ip>:8000/api';

  return (
    <View style={{ backgroundColor: theme.colors.surface.primary, borderRadius: semanticRadius.card, padding: semanticSpacing.md, gap: semanticSpacing.md, borderWidth: 1, borderColor: theme.colors.border.subtle }}>
      <Text style={{ fontSize: 11, color: theme.colors.text.secondary, lineHeight: 14 }}>Configure the Laravel backend API URL for physical device testing.</Text>
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 11, fontWeight: '600', letterSpacing: 0.3, textTransform: 'uppercase', color: theme.colors.text.tertiary }}>Current</Text>
        <Text style={{ fontSize: 11, fontFamily: 'monospace', color: theme.colors.text.primary }}>{apiUrl || 'loading...'}</Text>
      </View>
      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 11, fontWeight: '600', letterSpacing: 0.3, textTransform: 'uppercase', color: theme.colors.text.tertiary }}>New URL</Text>
        <TextInput
          value={apiUrl}
          onChangeText={setApiUrl}
          placeholder={suggestedUrl}
          placeholderTextColor={theme.colors.text.tertiary}
          style={{
            backgroundColor: theme.colors.background.primary,
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
            color: theme.colors.text.primary,
            fontSize: 12,
            fontFamily: 'monospace',
            borderWidth: 1,
            borderColor: theme.colors.border.subtle,
          }}
        />
        <Text style={{ fontSize: 10, color: theme.colors.text.tertiary }}>Suggested: {suggestedUrl}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
        <TactilePressable onPress={handleSave} haptic="commit" disabled={testing || !apiUrl.trim()} style={{ flex: 1, backgroundColor: theme.colors.accent.primary, borderRadius: 999, paddingVertical: 12, opacity: testing ? 0.6 : 1 }}>
          <Text style={{ color: theme.colors.accent.onPrimary, textAlign: 'center', fontWeight: '700', fontSize: 12, letterSpacing: 0.3, textTransform: 'uppercase' }}>{testing ? 'Testing...' : 'Save & Test'}</Text>
        </TactilePressable>
        <TactilePressable onPress={handleReset} haptic="tap" style={{ backgroundColor: theme.colors.surface.primary, borderRadius: 999, paddingVertical: 12, paddingHorizontal: 20, borderWidth: 1, borderColor: theme.colors.border.subtle }}>
          <Text style={{ color: theme.colors.text.primary, fontWeight: '600', fontSize: 12 }}>Reset</Text>
        </TactilePressable>
      </View>
    </View>
  );
}
