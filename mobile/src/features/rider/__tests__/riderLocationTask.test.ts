jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  ActivityType: { OtherNavigation: 4 },
  hasStartedLocationUpdatesAsync: jest.fn(),
  startLocationUpdatesAsync: jest.fn(),
  stopLocationUpdatesAsync: jest.fn(),
}));

jest.mock('expo-task-manager', () => ({ defineTask: jest.fn() }));

jest.mock('../../../lib/apiClient', () => ({
  fetchActiveDeliveries: jest.fn(),
  sendRiderLocation: jest.fn(),
}));

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { fetchActiveDeliveries, sendRiderLocation } from '../../../lib/apiClient';
import {
  handleRiderLocationTask,
  RIDER_LOCATION_TASK,
  startRiderBackgroundLocationUpdates,
  stopRiderBackgroundLocationUpdates,
} from '../riderLocationTask';

const location = (latitude: number, longitude: number, accuracy: number | null = 8) => ({
  coords: { latitude, longitude, accuracy },
  timestamp: 1,
}) as Location.LocationObject;

describe('rider background location task', () => {
  beforeEach(() => {
    (Location.startLocationUpdatesAsync as jest.Mock).mockClear();
    (Location.stopLocationUpdatesAsync as jest.Mock).mockClear();
    (sendRiderLocation as jest.Mock).mockClear();
    (fetchActiveDeliveries as jest.Mock).mockClear();
    (Location.hasStartedLocationUpdatesAsync as jest.Mock).mockResolvedValue(false);
    (fetchActiveDeliveries as jest.Mock).mockResolvedValue([]);
  });

  it('registers its native callback at module load', () => {
    expect(TaskManager.defineTask).toHaveBeenCalledWith(RIDER_LOCATION_TASK, handleRiderLocationTask);
  });

  it('uploads the newest fix with only deliveries still out for delivery', async () => {
    (fetchActiveDeliveries as jest.Mock).mockResolvedValue([
      { id: 41, status: 'out_for_delivery' },
      { id: 42, status: 'preparing' },
      { id: 43, status: 'out_for_delivery' },
    ]);
    const first = location(-30.5, 29.4);
    const newest = location(-30.6, 29.5, 5);

    await handleRiderLocationTask({
      data: { locations: [first, newest] },
      error: null,
      executionInfo: { eventId: 'test', taskName: RIDER_LOCATION_TASK },
    });

    expect(sendRiderLocation).toHaveBeenCalledWith(-30.6, 29.5, 5, [41, 43]);
    expect(Location.stopLocationUpdatesAsync).not.toHaveBeenCalled();
  });

  it('stops native tracking when no active delivery remains', async () => {
    (Location.hasStartedLocationUpdatesAsync as jest.Mock).mockResolvedValue(true);

    await handleRiderLocationTask({
      data: { locations: [location(-30.5, 29.4)] },
      error: null,
      executionInfo: { eventId: 'test', taskName: RIDER_LOCATION_TASK },
    });

    expect(Location.stopLocationUpdatesAsync).toHaveBeenCalledWith(RIDER_LOCATION_TASK);
    expect(sendRiderLocation).not.toHaveBeenCalled();
  });

  it('does not register duplicate native subscriptions', async () => {
    (Location.hasStartedLocationUpdatesAsync as jest.Mock).mockResolvedValue(true);

    await startRiderBackgroundLocationUpdates();

    expect(Location.startLocationUpdatesAsync).not.toHaveBeenCalled();
  });

  it('stops the native subscription only when it is registered', async () => {
    (Location.hasStartedLocationUpdatesAsync as jest.Mock).mockResolvedValue(false);

    await stopRiderBackgroundLocationUpdates();

    expect(Location.stopLocationUpdatesAsync).not.toHaveBeenCalled();
  });
});
