import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { TaskManagerTaskBody } from 'expo-task-manager';
import { fetchActiveDeliveries, sendRiderLocation } from '../../lib/apiClient';

export const RIDER_LOCATION_TASK = 'spargs-rider-location-updates';

type RiderLocationTaskData = { locations?: Location.LocationObject[] };

/**
 * Native location callback. It is defined at module load so iOS and Android
 * can invoke it without mounting the React tree. Orders are re-read on every
 * callback, which lets the task stop itself shortly after the last delivery
 * is completed even if the rider app is still in the background.
 */
export async function handleRiderLocationTask(
  { data, error }: TaskManagerTaskBody<RiderLocationTaskData>,
): Promise<void> {
  if (error) {
    console.warn('[RiderLocation] Background task failed:', error.message);
    return;
  }

  const location = data.locations?.at(-1);
  if (!location) return;

  try {
    const activeOrderIds = (await fetchActiveDeliveries())
      .filter((order) => order.status === 'out_for_delivery')
      .map((order) => order.id);

    if (activeOrderIds.length === 0) {
      if (await Location.hasStartedLocationUpdatesAsync(RIDER_LOCATION_TASK)) {
        await Location.stopLocationUpdatesAsync(RIDER_LOCATION_TASK);
      }
      return;
    }

    await sendRiderLocation(
      location.coords.latitude,
      location.coords.longitude,
      location.coords.accuracy ?? undefined,
      activeOrderIds,
    );
  } catch (taskError) {
    // The OS will deliver another fix; a transient network failure should not
    // terminate the native location subscription.
    console.warn('[RiderLocation] Could not upload background location:', taskError);
  }
}

TaskManager.defineTask(RIDER_LOCATION_TASK, handleRiderLocationTask);

export async function startRiderBackgroundLocationUpdates(): Promise<void> {
  if (await Location.hasStartedLocationUpdatesAsync(RIDER_LOCATION_TASK)) return;

  await Location.startLocationUpdatesAsync(RIDER_LOCATION_TASK, {
    accuracy: Location.Accuracy.Balanced,
    timeInterval: 30_000,
    distanceInterval: 20,
    activityType: Location.ActivityType.OtherNavigation,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'Spargs delivery in progress',
      notificationBody: 'Sharing your location while you complete an active delivery.',
      killServiceOnDestroy: false,
    },
  });
}

export async function stopRiderBackgroundLocationUpdates(): Promise<void> {
  if (await Location.hasStartedLocationUpdatesAsync(RIDER_LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(RIDER_LOCATION_TASK);
  }
}
