import React from 'react';
import { Alert, View } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import {
  FerrostarProvider,
  ManualLocationProvider,
  useFerrostar,
  type SpeechEngine,
} from '@stadiamaps/ferrostar-core-react-native';
import { WaypointKind } from '@stadiamaps/ferrostar-uniffi-react-native';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';
import { getApiBaseUrl, markDelivered } from '../../../lib/apiClient';
import { queryKeys } from '../../../lib/queryKeys';
import { RiderNavigationScreen } from '../RiderNavigationScreen';

jest.mock('../offlineMap', () => ({
  getOfflineMapStyle: jest.fn(() => Promise.resolve('test://offline-style')),
}));

const mockGoBack = jest.fn();
const mockShow = jest.fn();
const mockRemove = jest.fn();
const mockInvalidateQueries = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack, navigate: jest.fn() }),
  useRoute: () => ({
    params: {
      orderId: 42,
      storeName: 'Musgrave',
      deliveryLat: -29.86,
      deliveryLng: 31.03,
    },
  }),
}));

jest.mock('@maplibre/maplibre-react-native');

jest.mock('@stadiamaps/ferrostar-maplibre-react-native', () => {
  const React = require('react');
  const CameraContext = React.createContext(null);

  return {
    BorderedPolyline: () => null,
    CameraProvider: ({ children }: { children: React.ReactNode }) => {
      const [muted, setMuted] = React.useState(false);
      const value = {
        cameraChange: jest.fn(),
        cameraMode: 'following',
        muted,
        overview: jest.fn(),
        recenter: jest.fn(),
        toggleMuted: () => setMuted((current: boolean) => {
          const next = !current;
          mockCore.handleMuted(next);
          return next;
        }),
        zoomIn: jest.fn(),
        zoomOut: jest.fn(),
      };
      return React.createElement(CameraContext.Provider, { value }, children);
    },
    LocalizedDistanceFormatter: () => ({ format: (distance: number) => `${distance} m` }),
    LocalizedDurationFormatter: () => ({ format: (duration: number) => `${duration} s` }),
    ManeuverImage: () => null,
    NavigationCamera: () => null,
    NavigationPuck: () => null,
    getIcon: () => null,
    useCamera: () => React.useContext(CameraContext),
  };
});

jest.mock('expo-location', () => ({
  Accuracy: { High: 4, Balanced: 3, Low: 1 },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  watchPositionAsync: jest.fn(),
}));

// queryKeys.ts imported the real QueryClient at module load, so spread the
// actual module and only replace the hook the navigation screen consumes.
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: jest.fn(() => ({ invalidateQueries: mockInvalidateQueries })),
}));

jest.mock('../../../lib/apiClient', () => ({
  getApiBaseUrl: jest.fn(),
  markDelivered: jest.fn(),
}));

jest.mock('../../../components/shared/GlassToast', () => ({
  useToast: () => ({ show: mockShow }),
}));

const mockRoute = { id: 'route-1' } as any;
const mockLocationProvider = {
  subscribe: jest.fn(() => ({ unsubscribe: jest.fn() })),
  getSnapshot: jest.fn(() => ({})),
  updateLocation: jest.fn(),
  updateHeading: jest.fn(),
};
const mockCore = {
  getRoutes: jest.fn(),
  startNavigation: jest.fn(),
  stopNavigation: jest.fn(),
  handleMuted: jest.fn(),
  addStateListener: jest.fn(() => 1),
  removeStateListener: jest.fn(),
};

let capturedSpeechEngine: SpeechEngine | null = null;

const FIX = {
  coords: { latitude: -29.9, longitude: 31.0, accuracy: 10 },
  timestamp: 1_700_000_000_000,
};

beforeEach(() => {
  jest.clearAllMocks();
  capturedSpeechEngine = null;

  (getApiBaseUrl as jest.Mock).mockResolvedValue('http://10.0.2.2:8000/api');
  (markDelivered as jest.Mock).mockResolvedValue({ id: 42 });
  (Location.getForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
  (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'granted' });
  (Location.getCurrentPositionAsync as jest.Mock).mockResolvedValue(FIX);
  (Location.getLastKnownPositionAsync as jest.Mock).mockResolvedValue(null);
  (Location.watchPositionAsync as jest.Mock).mockResolvedValue({ remove: mockRemove });

  (useFerrostar as jest.Mock).mockReturnValue(mockCore);
  (ManualLocationProvider as jest.Mock).mockImplementation(() => mockLocationProvider);
  (FerrostarProvider as jest.Mock).mockImplementation((props: any) => {
    capturedSpeechEngine = props.speechEngine;
    return React.createElement(View, { testID: 'ferrostar-provider' }, props.children);
  });

  mockCore.getRoutes.mockResolvedValue([mockRoute]);
});

async function renderScreen() {
  const result = await render(<RiderNavigationScreen />);
  await waitFor(() => expect(capturedSpeechEngine).not.toBeNull());
  return result;
}

async function confirmDelivery(alertSpy: jest.SpyInstance) {
  const confirmButton = alertSpy.mock.calls[0][2]?.find(
    (button: { text?: string; onPress?: () => void | Promise<void> }) =>
      button.text === 'Mark delivered',
  );
  await confirmButton?.onPress?.();
}

describe('RiderNavigationScreen', () => {
  it('fetches a route from the single GPS fix and starts navigation with the first route', async () => {
    await renderScreen();

    await waitFor(() => expect(mockCore.getRoutes).toHaveBeenCalledTimes(1));
    const [initialLocation, waypoints] = mockCore.getRoutes.mock.calls[0];
    expect(initialLocation.coordinates).toEqual({ lat: -29.9, lng: 31.0 });
    expect(waypoints).toHaveLength(1);
    expect(waypoints[0].coordinate).toEqual({ lat: -29.86, lng: 31.03 });
    expect(waypoints[0].kind).toBe(WaypointKind.Break);
    expect(mockLocationProvider.updateLocation).toHaveBeenCalledWith(
      expect.objectContaining({ coordinates: { lat: -29.9, lng: 31.0 } }),
    );
    await waitFor(() => expect(mockCore.startNavigation).toHaveBeenCalledWith(mockRoute));
    expect(Location.watchPositionAsync).toHaveBeenCalledWith(
      expect.objectContaining({ distanceInterval: 5 }),
      expect.any(Function),
    );
  });

  it('shows a toast and goes back when an upstream failure yields an empty route result', async () => {
    // The real Ferrostar SDK swallows upstream routing errors and resolves
    // with [] instead of rejecting, so an empty result is the failure contract
    // the screen must handle.
    mockCore.getRoutes.mockResolvedValueOnce([]);
    await renderScreen();

    await waitFor(() => expect(mockShow).toHaveBeenCalledWith(expect.stringMatching(/route|navigation/i)));
    expect(mockGoBack).toHaveBeenCalled();
    expect(mockCore.startNavigation).not.toHaveBeenCalled();
  });

  it('shows a toast and goes back when no routes are returned, without starting navigation', async () => {
    mockCore.getRoutes.mockResolvedValueOnce([]);
    await renderScreen();

    await waitFor(() => expect(mockShow).toHaveBeenCalledWith(expect.stringMatching(/route|navigation/i)));
    expect(mockGoBack).toHaveBeenCalled();
    expect(mockCore.startNavigation).not.toHaveBeenCalled();
  });

  it('shows a toast and goes back when location permission is denied, without requesting routes', async () => {
    (Location.getForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
    await renderScreen();

    await waitFor(() => expect(mockShow).toHaveBeenCalledWith(expect.stringMatching(/location|permission/i)));
    expect(mockGoBack).toHaveBeenCalled();
    expect(mockCore.getRoutes).not.toHaveBeenCalled();
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('requests foreground permission for a fresh rider when it is undetermined', async () => {
    (Location.getForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'undetermined' });
    await renderScreen();

    await waitFor(() => expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockCore.getRoutes).toHaveBeenCalledTimes(1));
    expect(mockShow).not.toHaveBeenCalled();
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  it('shows a toast and goes back when an undetermined rider denies the OS prompt', async () => {
    (Location.getForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'undetermined' });
    (Location.requestForegroundPermissionsAsync as jest.Mock).mockResolvedValue({ status: 'denied' });
    await renderScreen();

    await waitFor(() => expect(mockShow).toHaveBeenCalledWith(expect.stringMatching(/location|permission/i)));
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockGoBack).toHaveBeenCalled();
    expect(mockCore.getRoutes).not.toHaveBeenCalled();
  });

  it('shows a toast and goes back when there is no GPS fix, without requesting routes', async () => {
    (Location.getCurrentPositionAsync as jest.Mock).mockRejectedValueOnce(new Error('no fix'));
    await renderScreen();

    await waitFor(() =>
      expect(mockShow).toHaveBeenCalledWith(
        'Unable to get your location. Check location services and try again.',
      ),
    );
    expect(mockGoBack).toHaveBeenCalled();
    expect(mockCore.getRoutes).not.toHaveBeenCalled();
  });

  it('uses a recent accurate cached fix when the current-location request times out', async () => {
    const cachedFix = {
      coords: { latitude: -29.88, longitude: 31.02, accuracy: 25 },
      timestamp: Date.now(),
    };
    (Location.getCurrentPositionAsync as jest.Mock).mockReturnValueOnce(new Promise(() => {}));
    (Location.getLastKnownPositionAsync as jest.Mock).mockResolvedValueOnce(cachedFix);

    await renderScreen();

    await waitFor(() => expect(mockCore.startNavigation).toHaveBeenCalledWith(mockRoute), {
      timeout: 8000,
    });
    expect(Location.getLastKnownPositionAsync).toHaveBeenCalledWith({
      maxAge: 30_000,
      requiredAccuracy: 100,
    });
    expect(mockCore.getRoutes.mock.calls[0][0].coordinates).toEqual({
      lat: -29.88,
      lng: 31.02,
    });
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  it('times out a hanging GPS fix and never shows an empty map while waiting', async () => {
    // No fix resolves: the 5s timeout must reject into the existing catch.
    (Location.getCurrentPositionAsync as jest.Mock).mockReturnValueOnce(new Promise(() => {}));
    const { queryByTestId } = await renderScreen();

    expect(queryByTestId('navigation-map')).toBeNull();
    expect(queryByTestId('rider-navigation-stub')).not.toBeNull();

    await waitFor(
      () => expect(mockShow).toHaveBeenCalledWith(expect.stringMatching(/location|gps|navigation/i)),
      { timeout: 8000 },
    );
    expect(mockGoBack).toHaveBeenCalled();
    expect(mockCore.getRoutes).not.toHaveBeenCalled();
    expect(queryByTestId('navigation-map')).toBeNull();
  });

  it('shows NavigationMap only after navigation has actually started', async () => {
    let resolveFix!: (value: typeof FIX) => void;
    (Location.getCurrentPositionAsync as jest.Mock).mockReturnValueOnce(
      new Promise((resolve) => { resolveFix = resolve; }),
    );
    const { queryByTestId } = await renderScreen();

    expect(queryByTestId('navigation-map')).toBeNull();
    resolveFix(FIX);
    await waitFor(() => expect(queryByTestId('navigation-map')).not.toBeNull());
    expect(mockCore.startNavigation).toHaveBeenCalledWith(mockRoute);
  });

  it('stops navigation, removes the watcher and goes back on End Navigation', async () => {
    const { getByRole } = await renderScreen();
    await waitFor(() => expect(mockCore.startNavigation).toHaveBeenCalled());

    fireEvent.press(getByRole('button', { name: /end navigation/i }));

    expect(mockCore.stopNavigation).toHaveBeenCalled();
    expect(mockRemove).toHaveBeenCalled();
    expect(mockGoBack).toHaveBeenCalled();
  });

  it('requires delivery confirmation before marking the order delivered', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    try {
      const { getByRole } = await renderScreen();
      await waitFor(() => expect(mockCore.startNavigation).toHaveBeenCalled());

      fireEvent.press(getByRole('button', { name: /mark delivered/i }));

      expect(alertSpy).toHaveBeenCalledWith(
        'Confirm delivery',
        expect.any(String),
        expect.arrayContaining([expect.objectContaining({ text: 'Mark delivered' })]),
        { cancelable: true },
      );
      expect(markDelivered).not.toHaveBeenCalled();

      await confirmDelivery(alertSpy);

      await waitFor(() => expect(markDelivered).toHaveBeenCalledWith(42));
      expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.order(42) });
      expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.activeDeliveries });
      expect(mockInvalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.availableOrders });
      expect(mockCore.stopNavigation).toHaveBeenCalled();
      expect(mockRemove).toHaveBeenCalled();
      expect(mockGoBack).toHaveBeenCalled();
    } finally {
      alertSpy.mockRestore();
    }
  });

  it('toasts and stays on screen when Mark Delivered fails', async () => {
    (markDelivered as jest.Mock).mockRejectedValueOnce(new Error('network'));
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    try {
      const { getByRole } = await renderScreen();
      await waitFor(() => expect(mockCore.startNavigation).toHaveBeenCalled());

      fireEvent.press(getByRole('button', { name: /mark delivered/i }));
      await confirmDelivery(alertSpy);

      await waitFor(() => expect(mockShow).toHaveBeenCalledWith(expect.stringMatching(/deliver/i)));
      expect(mockGoBack).not.toHaveBeenCalled();
      expect(mockCore.stopNavigation).not.toHaveBeenCalled();
      expect(mockInvalidateQueries).not.toHaveBeenCalled();
    } finally {
      alertSpy.mockRestore();
    }
  });

  it('stops navigation and removes the watcher on unmount', async () => {
    const { unmount } = await renderScreen();
    await waitFor(() => expect(Location.watchPositionAsync).toHaveBeenCalled());

    unmount();

    // The watcher promise may settle after unmount; the cancelled branch must
    // still remove it rather than leaking a subscription.
    await waitFor(() => expect(mockRemove).toHaveBeenCalled());
    expect(mockCore.stopNavigation).toHaveBeenCalled();
  });

  it('routes speech through expo-speech at zero volume after the mute toggle is pressed', async () => {
    const { getByRole } = await renderScreen();
    // Controls only mount once navigation has started.
    await waitFor(() => expect(mockCore.startNavigation).toHaveBeenCalled());

    fireEvent.press(getByRole('button', { name: /mute/i }));
    expect(mockCore.handleMuted).toHaveBeenCalledWith(true);
    await waitFor(() =>
      expect(getByRole('button', { name: /unmute voice guidance/i })).toBeTruthy(),
    );
    capturedSpeechEngine!.speak('Turn left', true);

    expect(Speech.speak).toHaveBeenCalledWith('Turn left', { volume: 0 });
  });

  it('shows accessible map controls, the destination marker and OSM credit', async () => {
    const { getByLabelText, getByRole, getByText } = await renderScreen();
    await waitFor(() => expect(mockCore.startNavigation).toHaveBeenCalled());

    expect(getByRole('button', { name: 'Show route overview' })).toBeTruthy();
    expect(getByRole('button', { name: 'Zoom in' })).toBeTruthy();
    expect(getByRole('button', { name: 'Zoom out' })).toBeTruthy();
    expect(getByLabelText('Delivery destination')).toBeTruthy();
    expect(getByText('© OpenStreetMap contributors')).toBeTruthy();
  });

  it('keeps voice guidance on by default', async () => {
    await renderScreen();

    capturedSpeechEngine!.speak('Turn left', false);

    expect(Speech.speak).toHaveBeenCalledWith('Turn left', { volume: 1 });
  });
});
