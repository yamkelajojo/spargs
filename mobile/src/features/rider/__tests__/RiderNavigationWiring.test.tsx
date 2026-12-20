import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RiderOrderDetailScreen } from '../RiderOrderDetailScreen';
import { RiderLocationGate } from '../RiderLocationGate';
import { RiderNavigationScreen } from '../RiderNavigationScreen';
import { useRiderLocationUpdates } from '../useRiderLocationUpdates';
import { TestWrapper } from '../../../test/utils';
import type { ApiOrder } from '../../../lib/types';

jest.mock('@maplibre/maplibre-react-native');

jest.mock('../offlineMap', () => ({
  getOfflineMapStyle: jest.fn(() => Promise.resolve('test://offline-style')),
}));

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQuery: jest.fn(),
  useQueryClient: jest.fn(),
}));

jest.mock('../../../lib/apiClient', () => ({
  getApiBaseUrl: jest.fn(() => Promise.resolve('http://10.0.2.2:8000/api')),
  fetchOrder: jest.fn(),
  fetchRouteGeometry: jest.fn(),
  markItemsBought: jest.fn(),
  markOutForDelivery: jest.fn(),
  markDelivered: jest.fn(),
}));

jest.mock('../useRiderLocationUpdates', () => ({
  useRiderLocationUpdates: jest.fn(),
}));

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: mockGoBack }),
  useRoute: () => ({ params: { orderId: 42 } }),
}));

const store = {
  id: 1,
  name: 'Musgrave',
  slug: 'musgrave',
  latitude: -29.85,
  longitude: 31.02,
  delivery_radius_km: 8,
};

function makeOrder(overrides: Partial<ApiOrder> = {}): ApiOrder {
  return {
    id: 42,
    status: 'out_for_delivery',
    payment_status: 'pending',
    payment_method: 'cod',
    delivery_address: '1 Main Road, Durban',
    delivery_notes: null,
    delivery_latitude: -29.86,
    delivery_longitude: 31.03,
    subtotal_cents: 1000,
    delivery_fee_cents: 2500,
    total_cents: 3500,
    customer_confirmed_at: null,
    created_at: '2026-08-01T10:00:00Z',
    rider_rating: null,
    items: [
      { id: 11, product_id: 7, quantity: 1, unit_price_cents: 1000, product_snapshot: { name: 'Bread', unit: 'each' } },
    ],
    store,
    rider: null,
    activity_logs: [],
    ...overrides,
  };
}

function renderOrderDetail(order: ApiOrder) {
  (useQuery as jest.Mock).mockImplementation(({ queryKey }: { queryKey: readonly unknown[] }) => {
    if (queryKey[0] === 'order') return { data: order, isLoading: false, error: null };
    return { data: undefined };
  });
  (useQueryClient as jest.Mock).mockReturnValue({ invalidateQueries: jest.fn() });
  return render(<RiderOrderDetailScreen />);
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('RiderOrderDetail → RiderNavigation wiring', () => {
  it('offers Start Navigation for an out-for-delivery order with coordinates and navigates with them', async () => {
    const { getByRole } = await renderOrderDetail(makeOrder());

    fireEvent.press(getByRole('button', { name: 'Start Navigation' }));

    expect(mockNavigate).toHaveBeenCalledWith(
      'RiderNavigation',
      expect.objectContaining({ orderId: 42, deliveryLat: -29.86, deliveryLng: 31.03 }),
    );
  });

  it('does not offer Start Navigation when delivery coordinates are missing', async () => {
    const { queryByRole } = await renderOrderDetail(makeOrder({ delivery_latitude: null, delivery_longitude: null }));
    expect(queryByRole('button', { name: 'Start Navigation' })).toBeNull();
  });

  it('does not offer Start Navigation before the order is out for delivery', async () => {
    const { queryByRole } = await renderOrderDetail(makeOrder({ status: 'preparing' }));
    expect(queryByRole('button', { name: 'Start Navigation' })).toBeNull();
  });
});

describe('RiderLocationGate single mount', () => {
  it('mounts useRiderLocationUpdates exactly once', async () => {
    await render(
      <TestWrapper>
        <RiderLocationGate />
      </TestWrapper>,
    );
    await waitFor(() => expect(useRiderLocationUpdates).toHaveBeenCalledTimes(1));
  });

  it('still mounts the location hook once when the navigation screen is also present', async () => {
    const { getByTestId } = await render(
      <TestWrapper>
        <RiderLocationGate />
        <RiderNavigationScreen />
      </TestWrapper>,
    );
    // With a resolved API base URL the wrapper mounts FerrostarProvider, so
    // this case really exercises navigation presence (not just the loader).
    await waitFor(() => expect(getByTestId('ferrostar-provider')).toBeTruthy());
    await waitFor(() => expect(useRiderLocationUpdates).toHaveBeenCalledTimes(1));
  });
});
