import { render, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Alert } from 'react-native';
import { OrderDetailScreen } from '../OrderDetailScreen';
import {
  fetchOrder,
  cancelOrder,
  confirmDelivery,
  reviewOrder,
  fetchOrderRiderTrail,
  downloadOrderRiderTrailGpx,
  createCheckoutPaymentIntent,
  confirmCheckoutPayment,
} from '../../../lib/apiClient';
import { saveAndShareGpx } from '../../../lib/gpxFile';
import { ApiError } from '../../../lib/api';
import type { ApiOrder } from '../../../lib/types';
import { copy } from '../../../lib/strings';
import { TestWrapper } from '../../../test/utils';

jest.mock('../../../lib/apiClient', () => ({
  fetchOrder: jest.fn(),
  cancelOrder: jest.fn(),
  confirmDelivery: jest.fn(),
  reviewOrder: jest.fn(),
  fetchOrderRiderTrail: jest.fn(),
  downloadOrderRiderTrailGpx: jest.fn(),
  createCheckoutPaymentIntent: jest.fn(),
  confirmCheckoutPayment: jest.fn(),
}));

jest.mock('../../../lib/gpxFile', () => ({
  saveAndShareGpx: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: jest.fn().mockResolvedValue(undefined),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
}));

const clients: QueryClient[] = [];

const mockGoBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: mockGoBack }),
  useRoute: () => ({ params: { orderId: 42 } }),
  useIsFocused: () => true,
}));

const baseOrder: ApiOrder = {
  id: 42,
  status: 'pending',
  payment_status: 'pending',
  payment_method: 'cod',
  delivery_address: '1 Main Road, Durban',
  delivery_notes: null,
  subtotal_cents: 12300,
  delivery_fee_cents: 2500,
  total_cents: 14800,
  customer_confirmed_at: null,
  created_at: '2026-08-01T10:00:00Z',
  rider_rating: null,
  items: [
    { id: 1, product_id: 7, quantity: 2, unit_price_cents: 1000, product_snapshot: { name: 'Bread', unit: 'each' } },
  ],
  store: null,
  rider: null,
  activity_logs: [],
};

function renderOrder(overrides: Partial<ApiOrder>) {
  (fetchOrder as jest.Mock).mockResolvedValue({ ...baseOrder, ...overrides });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  return render(
    <QueryClientProvider client={client}>
      <TestWrapper>
        <OrderDetailScreen />
      </TestWrapper>
    </QueryClientProvider>,
  );
}

const trailWithPoints = {
  points: [{ latitude: -29.85, longitude: 31.02, recorded_at: '2026-11-17T10:00:00Z' }],
};

beforeEach(() => {
  jest.clearAllMocks();
  (fetchOrderRiderTrail as jest.Mock).mockResolvedValue({ points: [] });
  (downloadOrderRiderTrailGpx as jest.Mock).mockResolvedValue('<gpx/>');
  (saveAndShareGpx as jest.Mock).mockResolvedValue(undefined);
});

afterEach(() => {
  for (const client of clients) {
    client.clear();
  }
  clients.length = 0;
});

describe('OrderDetailScreen', () => {
  it('renders the full status timeline for a pending order', async () => {
    await renderOrder({ status: 'pending' });
    expect(await screen.findByText('Order #42')).toBeTruthy();
    for (const label of ['Order received', 'Confirmed', 'Being packed', 'Out for delivery', 'Delivered']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });

  it('shows the cancelled state instead of the timeline for a cancelled order', async () => {
    await renderOrder({ status: 'cancelled' });
    expect(await screen.findByText(copy.orders.cancelled)).toBeTruthy();
    expect(screen.queryByText('Order received')).toBeNull();
  });

  it('shows the confirm-received button only when the order is out for delivery', async () => {
    await renderOrder({ status: 'preparing' });
    await screen.findByText('Order #42');
    expect(screen.queryByText(copy.orders.confirmReceived)).toBeNull();

    await renderOrder({ status: 'out_for_delivery' });
    expect(await screen.findByText(copy.orders.confirmReceived)).toBeTruthy();
  });

  it('calls confirmDelivery when the customer confirms receipt', async () => {
    await renderOrder({ status: 'out_for_delivery' });
    await screen.findByText(copy.orders.confirmReceived);
    await fireEvent.press(screen.getByText(copy.orders.confirmReceived));
    expect(confirmDelivery).toHaveBeenCalledWith(42);
  });

  it('shows the cancel action only while the order is cancellable', async () => {
    await renderOrder({ status: 'pending', payment_status: 'pending' });
    expect(await screen.findByText(copy.orders.cancel)).toBeTruthy();

    await renderOrder({ status: 'out_for_delivery', payment_status: 'pending' });
    await screen.findByText('Order #42');
    expect(screen.queryByText(copy.orders.cancel)).toBeNull();

    await renderOrder({ status: 'confirmed', payment_status: 'paid' });
    await screen.findByText('Order #42');
    expect(screen.queryByText(copy.orders.cancel)).toBeNull();
  });

  it('prefers the API can_cancel flag over the local rule', async () => {
    await renderOrder({ status: 'out_for_delivery', payment_status: 'pending', can_cancel: true });
    expect(await screen.findByText(copy.orders.cancel)).toBeTruthy();

    await renderOrder({ status: 'pending', payment_status: 'pending', can_cancel: false });
    await screen.findByText('Order #42');
    expect(screen.queryByText(copy.orders.cancel)).toBeNull();
  });

  it('renders a reason chip when the server rejects the cancellation with a 409 conflict', async () => {
    (cancelOrder as jest.Mock).mockRejectedValue(
      new ApiError('Order cannot be cancelled', 409, { message: 'Order cannot be cancelled', reason: 'order_not_cancellable', status: 409 }),
    );
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(((_title: unknown, _message: unknown, buttons?: Array<{ style?: string; onPress?: () => void }>) => {
      buttons?.find((b) => b.style === 'destructive')?.onPress?.();
    }) as typeof Alert.alert);
    try {
      await renderOrder({ status: 'confirmed', payment_status: 'pending' });
      await fireEvent.press(await screen.findByText(copy.orders.cancel));
      expect(await screen.findByText("Can't cancel — order already out")).toBeTruthy();
      expect(screen.queryByText(copy.auth.orderCancelled)).toBeNull();
    } finally {
      alertSpy.mockRestore();
    }
  });

  it('shows a generic chip when the cancel conflict has an unknown reason', async () => {
    (cancelOrder as jest.Mock).mockRejectedValue(
      new ApiError('Nope', 409, { message: 'Nope', reason: 'something_new', status: 409 }),
    );
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(((_title: unknown, _message: unknown, buttons?: Array<{ style?: string; onPress?: () => void }>) => {
      buttons?.find((b) => b.style === 'destructive')?.onPress?.();
    }) as typeof Alert.alert);
    try {
      await renderOrder({ status: 'confirmed', payment_status: 'pending' });
      await fireEvent.press(await screen.findByText(copy.orders.cancel));
      expect(await screen.findByText("This order can't be cancelled right now.")).toBeTruthy();
    } finally {
      alertSpy.mockRestore();
    }
  });

  it('confirms the cancellation through the Alert dialog', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await renderOrder({ status: 'confirmed', payment_status: 'pending' });
    await fireEvent.press(await screen.findByText(copy.orders.cancel));
    expect(alertSpy).toHaveBeenCalledWith(copy.orders.cancelThisOrder, copy.orders.cancelWarning, expect.any(Array));
    alertSpy.mockRestore();
  });

  it('shows the review card only when delivered and unrated', async () => {
    await renderOrder({ status: 'delivered', rider_rating: null });
    expect(await screen.findByText(copy.review.title)).toBeTruthy();

    await renderOrder({ status: 'delivered', rider_rating: 5 });
    await screen.findByText('Order #42');
    expect(screen.queryByText(copy.review.title)).toBeNull();

    await renderOrder({ status: 'preparing', rider_rating: null });
    await screen.findByText('Order #42');
    expect(screen.queryByText(copy.review.title)).toBeNull();
  });

  it('submits a rating when the review is filled in', async () => {
    await renderOrder({ status: 'delivered', rider_rating: null });
    await fireEvent.press(await screen.findByLabelText('1 stars'));
    await fireEvent.press(screen.getByText(copy.review.cta));
    expect(reviewOrder).toHaveBeenCalledWith(42, 1, undefined);
  });

  it('hides Download GPX when the order has no rider', async () => {
    (fetchOrderRiderTrail as jest.Mock).mockResolvedValue({ points: [] });
    await renderOrder({ status: 'delivered' });
    await screen.findByText('Order #42');
    expect(screen.queryByText('Download GPX')).toBeNull();
  });

  it('hides Download GPX when the rider has no recorded points', async () => {
    (fetchOrderRiderTrail as jest.Mock).mockResolvedValue({ points: [] });
    await renderOrder({ rider: { id: 9 }, status: 'delivered' });
    await screen.findByText('Order #42');
    expect(screen.queryByText('Download GPX')).toBeNull();
  });

  it('shows Download GPX for a delivered order with trail points', async () => {
    (fetchOrderRiderTrail as jest.Mock).mockResolvedValue(trailWithPoints);
    await renderOrder({ rider: { id: 9 }, status: 'delivered' });
    expect(await screen.findByText('Download GPX')).toBeTruthy();
  });

  it('downloads, saves and shares the GPX on press', async () => {
    (fetchOrderRiderTrail as jest.Mock).mockResolvedValue(trailWithPoints);
    (downloadOrderRiderTrailGpx as jest.Mock).mockResolvedValue('<gpx/>');
    await renderOrder({ rider: { id: 9 }, status: 'delivered' });
    await fireEvent.press(await screen.findByText('Download GPX'));

    expect(downloadOrderRiderTrailGpx).toHaveBeenCalledWith(42);
    await waitFor(() =>
      expect(saveAndShareGpx).toHaveBeenCalledWith('<gpx/>', 'order-42-trail.gpx'),
    );
  });

  it('shows a toast when the download fails', async () => {
    (fetchOrderRiderTrail as jest.Mock).mockResolvedValue(trailWithPoints);
    (downloadOrderRiderTrailGpx as jest.Mock).mockRejectedValue(new Error('boom'));
    await renderOrder({ rider: { id: 9 }, status: 'delivered' });
    await fireEvent.press(await screen.findByText('Download GPX'));

    expect(await screen.findByText('Could not download trail')).toBeTruthy();
    expect(saveAndShareGpx).not.toHaveBeenCalled();
  });

  it('retries a pending Ozow payment on the stored order', async () => {
    (createCheckoutPaymentIntent as jest.Mock).mockResolvedValue({
      data: { provider_intent_id: 'pi_sim_ozow_ok_42', client_secret: 'secret' },
    });
    (confirmCheckoutPayment as jest.Mock).mockResolvedValue({ data: { status: 'succeeded' } });

    await renderOrder({
      status: 'pending',
      payment_status: 'pending',
      payment_method: 'ozow',
      checkout_expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    await fireEvent.press(await screen.findByText('Retry online payment'));

    await waitFor(() => expect(createCheckoutPaymentIntent).toHaveBeenCalledWith(42, expect.any(String)));
    expect(confirmCheckoutPayment).toHaveBeenCalledWith('pi_sim_ozow_ok_42', 'secret');
    expect(await screen.findByText('Payment confirmed')).toBeTruthy();
  });

  it('shows a decline message when a simulated card payment is declined on retry', async () => {
    (createCheckoutPaymentIntent as jest.Mock).mockResolvedValue({
      data: { provider_intent_id: 'pi_sim_card_decline_42', client_secret: 'secret' },
    });
    (confirmCheckoutPayment as jest.Mock).mockResolvedValue({
      data: { status: 'requires_payment_method', last_error: 'Your card was declined.' },
    });

    await renderOrder({
      status: 'pending',
      payment_status: 'pending',
      payment_method: 'card',
      checkout_expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    await fireEvent.press(await screen.findByText('Retry online payment'));

    await waitFor(() => expect(createCheckoutPaymentIntent).toHaveBeenCalledWith(42, expect.any(String)));
    expect(confirmCheckoutPayment).toHaveBeenCalledWith('pi_sim_card_decline_42', 'secret');
    expect(await screen.findByText('Your card was declined.')).toBeTruthy();
  });

  it('forwards test_outcome to the payment intent when provided', async () => {
    (createCheckoutPaymentIntent as jest.Mock).mockResolvedValue({
      data: { provider_intent_id: 'pi_sim_test_42', client_secret: 'secret' },
    });
    (confirmCheckoutPayment as jest.Mock).mockResolvedValue({ data: { status: 'succeeded' } });

    await renderOrder({
      status: 'pending',
      payment_status: 'pending',
      payment_method: 'card',
      checkout_expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    await fireEvent.press(await screen.findByText('Retry online payment'));

    // The screen calls createCheckoutPaymentIntent without testOutcome by default;
    // the parameter is available for test harnesses to simulate declines.
    expect(createCheckoutPaymentIntent).toHaveBeenCalledWith(42, expect.any(String));
    const [, key] = (createCheckoutPaymentIntent as jest.Mock).mock.calls[0];
    expect(typeof key).toBe('string');
    // No test_outcome is forwarded unless explicitly passed.
    expect((createCheckoutPaymentIntent as jest.Mock).mock.calls[0].length).toBe(2);
  });

  it('shows a provider-specific refund message for a PayFast retry', async () => {
    (createCheckoutPaymentIntent as jest.Mock).mockResolvedValue({
      data: { provider_intent_id: 'pi_sim_payfast_ok_42', client_secret: 'secret' },
    });
    (confirmCheckoutPayment as jest.Mock).mockResolvedValue({
      data: { status: 'refunded' },
    });

    await renderOrder({
      status: 'pending',
      payment_status: 'pending',
      payment_method: 'payfast',
      checkout_expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    await fireEvent.press(await screen.findByText('Retry online payment'));

    expect(
      await screen.findByText('The store could not fulfil this order. Your PayFast payment was refunded.'),
    ).toBeTruthy();
  });

  it('shows the server expired-window error when retrying payment', async () => {
    (createCheckoutPaymentIntent as jest.Mock).mockRejectedValue(
      new ApiError('The payment window for this order has expired.', 422, {
        message: 'The payment window for this order has expired.',
      }),
    );

    await renderOrder({
      status: 'pending',
      payment_status: 'pending',
      payment_method: 'ozow',
      checkout_expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    await fireEvent.press(await screen.findByText('Retry online payment'));

    expect(await screen.findByText('The payment window for this order has expired.')).toBeTruthy();
  });

  it('shows the server failure message when payment confirmation fails', async () => {
    (createCheckoutPaymentIntent as jest.Mock).mockResolvedValue({
      data: { provider_intent_id: 'pi_sim_ozow_ok_42', client_secret: 'secret' },
    });
    (confirmCheckoutPayment as jest.Mock).mockRejectedValue(
      new ApiError('Payment service unavailable.', 503, { message: 'Payment service unavailable.' }),
    );

    await renderOrder({
      status: 'pending',
      payment_status: 'pending',
      payment_method: 'ozow',
      checkout_expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    await fireEvent.press(await screen.findByText('Retry online payment'));

    expect(await screen.findByText('Payment service unavailable.')).toBeTruthy();
  });
});
