import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking } from 'react-native';
import * as Location from 'expo-location';
import { useQuery } from '@tanstack/react-query';
import { sendRiderLocation, fetchActiveDeliveries } from '../../lib/apiClient';
import { queryKeys } from '../../lib/queryKeys';
import { useSession } from '../../stores/session';
import { startRiderBackgroundLocationUpdates, stopRiderBackgroundLocationUpdates } from './riderLocationTask';

const LOCATION_UPDATE_INTERVAL_MS = 30_000;
const LOCATION_ACCURACY = Location.Accuracy.Balanced;

/**
 * Online riders publish foreground positions for the operations map. Active
 * deliveries also register a native location task so updates continue while
 * the app is backgrounded. That task is removed when the rider has no active
 * delivery; idle online riders are only tracked while the app is open.
 */
export function useRiderLocationUpdates() {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const permissionPromptedRef = useRef(false);
  const [appState, setAppState] = useState(AppState.currentState);
  const riderIsAvailable = useSession((state) => state.user?.rider?.is_available === true);
  // A GPS fix plus POST can outlast the 30 s interval (or the effect can
  // restart while a request is in flight). Without this guard those runs pile
  // up and send duplicate/stale positions for the same delivery.
  const sendingRef = useRef(false);

  const { data: activeDeliveries = [] } = useQuery({
    queryKey: queryKeys.activeDeliveries,
    queryFn: fetchActiveDeliveries,
    refetchInterval: 60_000,
  });

  const activeOrderIds = activeDeliveries
    .filter((order) => order.status === 'out_for_delivery')
    .map((order) => order.id);
  const activeOrderKey = activeOrderIds.join(',');
  const hasActiveDelivery = activeOrderIds.length > 0;
  const shouldTrackInForeground = riderIsAvailable || hasActiveDelivery;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', setAppState);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!hasActiveDelivery) {
      permissionPromptedRef.current = false;
      void stopRiderBackgroundLocationUpdates().catch((err) => {
        console.warn('[RiderLocation] Could not stop background updates:', err);
      });
      return;
    }

    const enableBackgroundUpdates = async () => {
      try {
        let foreground = await Location.getForegroundPermissionsAsync();
        if (foreground.status !== 'granted') {
          foreground = await Location.requestForegroundPermissionsAsync();
        }
        if (cancelled || foreground.status !== 'granted') return;

        const background = await Location.getBackgroundPermissionsAsync();
        if (cancelled) return;
        if (background.status === 'granted') {
          await startRiderBackgroundLocationUpdates();
          return;
        }
        if (permissionPromptedRef.current) return;

        permissionPromptedRef.current = true;
        Alert.alert(
          'Keep delivery location active?',
          'Spargs will share your location with your store only while you have an active delivery, including when you switch apps or lock your phone. Tracking stops when the delivery is complete.',
          [
            { text: 'Not now', style: 'cancel' },
            {
              text: 'Continue',
              onPress: () => {
                void (async () => {
                  try {
                    const stillDelivering = (await fetchActiveDeliveries()).some(
                      (order) => order.status === 'out_for_delivery',
                    );
                    if (!stillDelivering) return;

                    const permission = await Location.requestBackgroundPermissionsAsync();
                    if (permission.status === 'granted') {
                      const stillDeliveringAfterPermission = (await fetchActiveDeliveries()).some(
                        (order) => order.status === 'out_for_delivery',
                      );
                      if (stillDeliveringAfterPermission) {
                        await startRiderBackgroundLocationUpdates();
                      }
                    } else {
                      Alert.alert(
                        'Background location is off',
                        'The operations map will only receive your location while Spargs is open. You can enable background location in system settings.',
                        [
                          { text: 'Later', style: 'cancel' },
                          { text: 'Open settings', onPress: () => void Linking.openSettings() },
                        ],
                      );
                    }
                  } catch (err) {
                    console.warn('[RiderLocation] Background permission request failed:', err);
                  }
                })();
              },
            },
          ],
        );
      } catch (err) {
        console.warn('[RiderLocation] Could not enable background updates:', err);
      }
    };

    void enableBackgroundUpdates();
    return () => {
      cancelled = true;
    };
  }, [hasActiveDelivery, activeOrderKey]);

  useEffect(() => {
    if (!shouldTrackInForeground || appState !== 'active') {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    const sendLocation = async () => {
      if (sendingRef.current) return;
      sendingRef.current = true;
      try {
        let permission = await Location.getForegroundPermissionsAsync();
        if (permission.status !== 'granted') {
          permission = await Location.requestForegroundPermissionsAsync();
        }
        if (permission.status !== 'granted') return;

        const location = await Location.getCurrentPositionAsync({ accuracy: LOCATION_ACCURACY });
        const orderIds = activeOrderKey ? activeOrderKey.split(',').map(Number) : [];
        await sendRiderLocation(location.coords.latitude, location.coords.longitude, location.coords.accuracy ?? undefined, orderIds);
      } catch (err) {
        console.warn('[RiderLocation] Failed to send location update:', err);
      } finally {
        sendingRef.current = false;
      }
    };

    // Send immediately when the rider comes online or a delivery starts.
    sendLocation();

    // Online riders remain visible while the app is open. Active deliveries
    // continue in the native task when the app goes to the background.
    intervalRef.current = setInterval(sendLocation, LOCATION_UPDATE_INTERVAL_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [shouldTrackInForeground, appState, activeOrderKey]);
}
