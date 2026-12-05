// Spargs Multi-Service: Rename "Rider" to "Runner" in UI copy where owner prefers (Spec §9.8)
// Domain model remains `Rider` in API/Types.

import { View, Text, ScrollView, RefreshControl } from 'react-native';
import { Bike, Star, PackageCheck, ShoppingBag, User, Package, Inbox, Clock } from '../../components/shared/FeatherIcons';
import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { textStyle, fontWeight } from '../../theme/typography';
import { semanticSpacing, semanticRadius } from '../../theme/spacing';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchRiderStats, fetchActiveDeliveries, fetchAvailableOrders, toggleAvailability, claimOrder } from '../../lib/apiClient';
import { queryKeys } from '../../lib/queryKeys';
import { formatZar } from '../../lib/currency';
import { useSession } from '../../stores/session';
import { TactilePressable } from '../../components/shared/TactilePressable';
import { EmptyState } from '../../components/shared/EmptyState';
import { FadeSlideIn } from '../../components/shared/FadeSlideIn';
import { CrashCascadeIn } from '../../components/shared/CrashCascadeIn';
import { useToast } from '../../components/shared/GlassToast';
import { copy } from '../../lib/strings';
import type { RootStackParamList } from '../../navigation/types';
import { useAdaptivePoll, createAdaptiveRefetchInterval } from '../../lib/adaptivePoll';
import { getOrderTotal } from '../../lib/orderTotal';
import { POLL_BASE_MS, POLL_MAX_MS } from '../../lib/constants';
import { useTopSafeArea } from '../../components/shared/ScreenHeader';
import { brand } from '../../theme/colors';
import { formatNumeric } from '../../lib/numbers';

export function RiderHomeScreen() {
  const theme = useTheme();
  const topInset = useTopSafeArea(semanticSpacing.sm);
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const toast = useToast();
  const user = useSession((s) => s.user);
  const isAvailable = user?.rider?.is_available ?? false;
  const [toggling, setToggling] = useState(false);
  const [claimingId, setClaimingId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { data: stats } = useQuery({ queryKey: queryKeys.riderStats, queryFn: fetchRiderStats });
  const activePoll = useAdaptivePoll(queryClient, queryKeys.activeDeliveries as unknown as unknown[], { baseIntervalMs: POLL_BASE_MS, maxIntervalMs: POLL_MAX_MS, backoffMultiplier: 2, shouldPoll: () => true, onError: (e) => console.warn('[RunnerHome] polling error', e) });
  const availablePoll = useAdaptivePoll(queryClient, queryKeys.availableOrders as unknown as unknown[], { baseIntervalMs: POLL_BASE_MS, maxIntervalMs: POLL_MAX_MS, backoffMultiplier: 2, shouldPoll: () => isAvailable, onError: (e) => console.warn('[RunnerHome] available polling error', e) });

  const { data: active = [], error: activeError } = useQuery({ queryKey: queryKeys.activeDeliveries, queryFn: fetchActiveDeliveries, refetchInterval: createAdaptiveRefetchInterval(activePoll) });
  const { data: available = [], error: availableError } = useQuery({ queryKey: queryKeys.availableOrders, queryFn: fetchAvailableOrders, refetchInterval: createAdaptiveRefetchInterval(availablePoll) });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.availableOrders });
    void queryClient.invalidateQueries({ queryKey: queryKeys.activeDeliveries });
    void queryClient.invalidateQueries({ queryKey: queryKeys.riderStats });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    invalidate();
    await new Promise((r) => setTimeout(r, 600));
    setRefreshing(false);
  };

  const onToggle = async () => {
    setToggling(true);
    try {
      await toggleAvailability();
      try {
        const { fetchCurrentUser } = await import('../../lib/apiClient');
        const fresh = await fetchCurrentUser();
        useSession.setState({ user: fresh });
      } catch {}
      toast.show(isAvailable ? copy.runner.goOffline : copy.runner.goOnline, { tone: isAvailable ? 'default' : 'success' });
      invalidate();
    } catch {
      toast.show('Could not update availability.');
    } finally {
      setToggling(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background, paddingTop: topInset }}>
      <FadeSlideIn delay={0} distance={10}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: semanticSpacing.lg, paddingVertical: semanticSpacing.md }}>
          <Text style={[textStyle.headline, { fontWeight: fontWeight.bold, color: theme.text }]}>Runners</Text>
          <TactilePressable onPress={onToggle} haptic="selection" accessibilityLabel={isAvailable ? "Go offline" : "Go online"} style={{ backgroundColor: isAvailable ? brand.orange : brand.navy, borderRadius: semanticRadius.full, paddingHorizontal: semanticSpacing.md, paddingVertical: semanticSpacing.sm }}>
            <Text style={{ color: theme.background, fontWeight: fontWeight.bold }}>{isAvailable ? "Go Offline" : "Go Online"}</Text>
          </TactilePressable>
        </View>
      </FadeSlideIn>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: semanticSpacing.lg, paddingBottom: semanticSpacing.xl }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Stats & Active Deliveries */}
        <FadeSlideIn delay={60} distance={10}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: semanticSpacing.md }}>
            <View style={{ flex: 1, marginRight: semanticSpacing.sm }}>
              <Text style={[textStyle.caption, { color: theme.textSecondary }]}>Deliveries Today</Text>
              <Text style={[textStyle.title, { color: theme.text, fontWeight: fontWeight.bold }]}>{stats?.total_deliveries ?? 0}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[textStyle.caption, { color: theme.textSecondary }]}>Earnings</Text>
              <Text style={[textStyle.title, { color: theme.text, fontWeight: fontWeight.bold }]}>{formatZar(stats?.total_earnings ?? 0)}</Text>
            </View>
          </View>
        </FadeSlideIn>

        {/* Active Deliveries */}
        {active.length > 0 && (
          <FadeSlideIn delay={120} distance={10}>
            <View style={{ marginBottom: semanticSpacing.lg }}>
              <Text style={[textStyle.subtitle, { color: theme.text, marginBottom: semanticSpacing.sm }]}>Active Deliveries</Text>
              {active.map((order) => (
                <TactilePressable
                  key={order.id}
                  onPress={() => navigation.navigate('OrderDetails', { orderId: order.id })}
                  style={{ backgroundColor: theme.surface, borderRadius: semanticRadius.md, padding: semanticSpacing.md, marginBottom: semanticSpacing.sm }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: semanticSpacing.sm }}>
                      <PackageCheck size={24} color={theme.primary} />
                      <View>
                        <Text style={[textStyle.body, { color: theme.text, fontWeight: fontWeight.bold }]}>Order #{order.id}</Text>
                        <Text style={[textStyle.caption, { color: theme.textSecondary }]}>{order.store_name} • {order.service}</Text>
                      </View>
                    </View>
                    <Clock size={18} color={theme.accent} />
                  </View>
                </TactilePressable>
              ))}
            </View>
          </FadeSlideIn>
        )}

        {/* Available Orders */}
        {available.length > 0 && (
          <FadeSlideIn delay={180} distance={10}>
            <View style={{ marginBottom: semanticSpacing.lg }}>
              <Text style={[textStyle.subtitle, { color: theme.text, marginBottom: semanticSpacing.sm }]}>Available Orders</Text>
              {available.map((order) => (
                <TactilePressable
                  key={order.id}
                  onPress={() => {
                    if (claimingId === order.id) return;
                    setClaimingId(order.id);
                    claimOrder(order.id).then(() => {
                      toast.show('Order claimed!', { tone: 'success' });
                      invalidate();
                    }).catch(() => {
                      toast.show('Could not claim order.');
                    }).finally(() => {
                      setClaimingId(null);
                    });
                  }}
                  disabled={claimingId === order.id}
                  style={{ backgroundColor: theme.surface, borderRadius: semanticRadius.md, padding: semanticSpacing.md, marginBottom: semanticSpacing.sm, opacity: claimingId === order.id ? 0.5 : 1 }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: semanticSpacing.sm }}>
                      <Package size={24} color={theme.primary} />
                      <View>
                        <Text style={[textStyle.body, { color: theme.text, fontWeight: fontWeight.bold }]}>Order #{order.id}</Text>
                        <Text style={[textStyle.caption, { color: theme.textSecondary }]}>{order.store_name} • {order.service}</Text>
                      </View>
                    </View>
                    <Text style={[textStyle.body, { color: theme.accent, fontWeight: fontWeight.bold }]}>{formatZar(getOrderTotal(order))}</Text>
                  </View>
                </TactilePressable>
              ))}
            </View>
          </FadeSlideIn>
        )}

        {/* Empty State */}
        {!active.length && !available.length && !isLoading && (
          <EmptyState
            icon={<PackageCheck size={48} color={theme.textSecondary} />}
            title="No deliveries"
            subtitle="Wait for an available order or check back later."
          />
        )}
      </ScrollView>
    </View>
  );
}
