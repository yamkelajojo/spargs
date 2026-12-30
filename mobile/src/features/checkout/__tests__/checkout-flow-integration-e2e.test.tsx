import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { CheckoutScreen } from '../CheckoutScreen';
import { placeOrder, validateFulfillment, createCheckoutPaymentIntent, confirmCheckoutPayment, fetchStores } from '../../../lib/apiClient';
import { getDeliveryCoords } from '../../../lib/deliveryCoords';
import type { ProductVO } from '../../../lib/product';
import { useCart } from '../../cart/store';
import { useSession } from '../../../stores/session';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import { TestWrapper } from '../../../test/utils';
import { copy } from '../../../lib/strings';
import type { ApiStore, ApiUser } from '../../../lib/types';

jest.mock('../../../lib/apiClient', () => ({
  placeOrder: jest.fn(),
  createCheckoutPaymentIntent: jest.fn(),
  confirmCheckoutPayment: jest.fn(),
  validateFulfillment: jest.fn(),
  syncCart: jest.fn(() => Promise.resolve({})),
  fetchStores: jest.fn(() => Promise.resolve([])),
  fetchAddresses: jest.fn(() => Promise.resolve([])),
  fetchPricing: jest.fn(() => Promise.resolve({ delivery_fee: 0, delivery_fee_cents: 0, free_delivery_threshold: 350, free_delivery_threshold_cents: 35000 })),
}));

jest.mock('../../../lib/deliveryCoords', () => ({
  getDeliveryCoords: jest.fn(),
}));

const mockUseProducts = jest.fn();
const mockUseAllProducts = jest.fn();
jest.mock('../../catalog/hooks', () => ({
  useProducts: (params: unknown) => mockUseProducts(params),
  useAllProducts: (params: unknown) => mockUseAllProducts(params),
}));

const mockReplace = jest.fn();
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ replace: mockReplace, navigate: mockNavigate }),
}));

const customer: ApiUser = {
  id: 1, name: 'Anna', email: 'anna@example.com', phone: null, role: 'customer', rider: null,
};

const testStore: ApiStore = {
  id: 3, name: 'Canna Collective Umgeni', slug: 'umgeni', delivery_radius_km: 8,
};

const product = (id: number, effective: number): ProductVO =>
  ({
    id, slug: `p${id}`, name: `Product ${id}`, description: null, unit: 'each', categoryId: 1, categoryName: 'Test Category',
    tags: [], images: [], basePriceCents: effective, salePriceCents: null,
    collectionPriceCents: null, effectivePriceCents: effective, brand: null, storageTip: null,
    keyPoints: [], isFeatured: false, isActive: true, stockLabel: '', storeCount: 0, stores: [],
  }) as ProductVO;

const catalog = [product(1, 3000), product(2, 2000)];
const coords = { latitude: -29.85, longitude: 31.02, usedFallback: false };
const renderScreen = async () => render(<CheckoutScreen />, { wrapper: TestWrapper });
const placeOrderButton = () => screen.getByRole('button', { name: /place order/i });
const waitForButtonEnabled = () =>
  waitFor(() => {
    expect(placeOrderButton().props.accessibilityState.disabled).toBe(false);
  }, { timeout: 3000 });

beforeEach(() => {
  jest.clearAllMocks();
  mockUseProducts.mockReturnValue({ data: catalog, isLoading: false });
  mockUseAllProducts.mockReturnValue({ data: catalog, isLoading: false });
  (getDeliveryCoords as jest.Mock).mockResolvedValue(coords);
  (validateFulfillment as jest.Mock).mockResolvedValue({ success: true, store: testStore });
  useCart.setState({ items: [] });
  useSession.setState({ status: 'authenticated', token: 't', user: customer });
  useDeliveryStore.setState({ fulfillmentStore: testStore, stores: [testStore] });
});

describe('Checkout flow integration', () => {
  it('places groceries and clothing in ONE order — there is no separate Nxiba basket', async () => {
    const clothing = { ...product(2, 5000), department: 'nxiba',
      stores: [{ id: 3, storeProductId: 12, name: 'Hub', slug: 'hub', stockQuantity: 8, availableQuantity: 8, isAvailable: true }] };
    mockUseAllProducts.mockReturnValue({ data: [product(1, 3000), clothing], isLoading: false });
    (fetchStores as jest.Mock).mockResolvedValueOnce([{ ...testStore, is_active: true, services: ['grocery', 'nxiba'] }]);
    (placeOrder as jest.Mock).mockResolvedValue({ data: { id: 22 }, dispatch: { status: 'pickup' } });
    useCart.setState({ items: [{ productId: '1', quantity: 1 }, { productId: '2', quantity: 1 }] });
    await renderScreen();

    // One basket: no tab to switch between, both lines ride together.
    expect(screen.queryByText('Nxiba basket')).toBeNull();

    await fireEvent.press(screen.getByText('pickup'));
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());
    await waitFor(() => expect(placeOrder).toHaveBeenCalledWith(expect.objectContaining({
      items: [{ product_id: 1, quantity: 1 }, { product_id: 2, quantity: 1 }],
      fulfilment_method: 'pickup', store_id: 3,
    })));
    await waitFor(() => expect(useCart.getState().items).toHaveLength(0));
  });
  it('retries payment on the existing order after a payment failure', async () => {
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
    (placeOrder as jest.Mock).mockResolvedValue({ data: { id: 21 }, dispatch: { status: 'assigned' } });
    (createCheckoutPaymentIntent as jest.Mock).mockResolvedValue({ data: { provider_intent_id: 'pi_test', client_secret: 'test' } });
    (confirmCheckoutPayment as jest.Mock).mockRejectedValueOnce(new Error('Connection lost'))
      .mockResolvedValueOnce({ data: { status: 'succeeded' } });
    await renderScreen();
    await fireEvent.changeText(screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder), 'Main Street, Kokstad, 4700');
    await waitForButtonEnabled();
    await fireEvent.press(screen.getByText('Card (simulated)'));
    await fireEvent.press(placeOrderButton());
    await waitFor(() => expect(screen.getByText('Retry online payment')).toBeTruthy());
    await fireEvent.press(screen.getByText('Retry online payment'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
    expect(placeOrder).toHaveBeenCalledTimes(1);
    expect(createCheckoutPaymentIntent).toHaveBeenCalledTimes(2);
    expect((createCheckoutPaymentIntent as jest.Mock).mock.calls[0][1]).toBe((createCheckoutPaymentIntent as jest.Mock).mock.calls[1][1]);
  });
  it('completes an Ozow payment through the simulated online checkout', async () => {
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
    (fetchStores as jest.Mock).mockResolvedValue([{ ...testStore, is_active: true, services: ['grocery'] }]);
    (placeOrder as jest.Mock).mockResolvedValue({ data: { id: 25 }, dispatch: { status: 'assigned', store_id: 3 } });
    (createCheckoutPaymentIntent as jest.Mock).mockResolvedValue({ data: { provider_intent_id: 'pi_sim_ozow_ok_25', client_secret: 'test' } });
    (confirmCheckoutPayment as jest.Mock).mockResolvedValue({ data: { status: 'succeeded' }, dispatch: { status: 'assigned', store_id: 3 } });
    await renderScreen();
    await fireEvent.press(screen.getByText('pickup'));
    await waitForButtonEnabled();
    await fireEvent.press(screen.getByText('Ozow (simulated)'));
    await fireEvent.press(placeOrderButton());
    await waitFor(() => expect(placeOrder).toHaveBeenCalledWith(expect.objectContaining({ payment_method: 'ozow' })));
    await waitFor(() => expect(createCheckoutPaymentIntent).toHaveBeenCalledWith(25, expect.any(String)));
    await waitFor(() => expect(confirmCheckoutPayment).toHaveBeenCalledWith('pi_sim_ozow_ok_25', 'test'));
    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  });

  it('locks payment methods while checkout is processing', async () => {
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
    let resolveOrder!: (value: {
      data: { id: number; payment_method: string };
      dispatch: { status: string };
    }) => void;
    (placeOrder as jest.Mock).mockImplementation(
      () => new Promise((resolve) => { resolveOrder = resolve; }),
    );
    (createCheckoutPaymentIntent as jest.Mock).mockResolvedValue({ data: { provider_intent_id: 'pi_sim_ozow_ok_26', client_secret: 'test' } });
    (confirmCheckoutPayment as jest.Mock).mockResolvedValue({ data: { status: 'succeeded' }, dispatch: { status: 'assigned', store_id: 3 } });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      'Main Street, Kokstad, 4700',
    );
    await waitForButtonEnabled();
    await fireEvent.press(screen.getByText('Ozow (simulated)'));
    await waitFor(() =>
      expect(screen.getByRole('radio', { name: /Ozow/i }).props.accessibilityState.checked).toBe(true),
    );
    fireEvent.press(placeOrderButton());

    await waitFor(() => expect(placeOrder).toHaveBeenCalled());
    const payfastOption = screen.getByRole('radio', { name: /PayFast/i });
    await waitFor(() => expect(payfastOption.props.accessibilityState.disabled).toBe(true));
    await fireEvent.press(payfastOption);
    expect(screen.getByRole('radio', { name: /Ozow/i }).props.accessibilityState.checked).toBe(true);
    expect(placeOrder).toHaveBeenCalledWith(expect.objectContaining({ payment_method: 'ozow' }));

    resolveOrder({ data: { id: 26, payment_method: 'ozow' }, dispatch: { status: 'payment_required' } });
    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  });

  it('uses the stored order method for retry decline and refund messages', async () => {
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
    (placeOrder as jest.Mock).mockResolvedValue({ data: { id: 27, payment_method: 'payfast' }, dispatch: { status: 'payment_required' } });
    (createCheckoutPaymentIntent as jest.Mock).mockResolvedValue({ data: { provider_intent_id: 'pi_sim_payfast_decline_27', client_secret: 'test' } });
    (confirmCheckoutPayment as jest.Mock)
      .mockResolvedValueOnce({
        data: { status: 'requires_payment_method', last_error: 'The simulated PayFast payment was declined.' },
      })
      .mockResolvedValueOnce({ data: { status: 'refunded' } });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      'Main Street, Kokstad, 4700',
    );
    await waitForButtonEnabled();
    await fireEvent.press(screen.getByText('Ozow (simulated)'));
    await fireEvent.press(placeOrderButton());

    expect(await screen.findByText('The simulated PayFast payment was declined.')).toBeTruthy();
    expect(screen.getByRole('radio', { name: /PayFast/i }).props.accessibilityState.checked).toBe(true);

    await fireEvent.press(screen.getByText('Retry online payment'));
    expect(
      await screen.findByText('The store could not fulfil this order. Your PayFast payment was refunded. Your cart is ready to try again.'),
    ).toBeTruthy();
    expect(createCheckoutPaymentIntent).toHaveBeenCalledTimes(2);
  });
  it('validates fulfillment and enables submit when address is valid', async () => {
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      'Main Street, Kokstad, 4700',
    );
    await waitForButtonEnabled();
    expect(placeOrderButton().props.accessibilityState.disabled).toBe(false);
  });

  it('places order and navigates to OrderPlaced with dispatch outcome', async () => {
    useCart.setState({
      items: [{ productId: '1', storeProductId: 11, quantity: 2 }, { productId: '2', storeProductId: null, quantity: 1 }],
    });
    (placeOrder as jest.Mock).mockResolvedValue({
      data: { id: 9 },
      dispatch: { status: 'assigned', rider_id: 7, store_id: 3 },
    });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      'Main Street, Kokstad, 4700',
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('OrderPlaced', {
      orderId: 9,
      dispatch: { status: 'assigned', rider_id: 7, store_id: 3 },
    }));
  });

  it('clears cart on successful dispatch', async () => {
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
    (placeOrder as jest.Mock).mockResolvedValue({
      data: { id: 10 },
      dispatch: { status: 'assigned', rider_id: 1, store_id: 3 },
    });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      'Main Street, Kokstad, 4700',
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());
    await waitFor(() => expect(useCart.getState().items).toHaveLength(0));
  });

  it('clears cart when dispatch is retrying after order acceptance', async () => {
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
    (placeOrder as jest.Mock).mockResolvedValue({
      data: { id: 11 },
      dispatch: { status: 'retrying' },
    });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      'Main Street, Kokstad, 4700',
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());
    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
    expect(useCart.getState().items).toHaveLength(0);
  });

  it('keeps cart when dispatch is cancelled', async () => {
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
    (placeOrder as jest.Mock).mockResolvedValue({
      data: { id: 12 },
      dispatch: { status: 'cancelled' },
    });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      'Main Street, Kokstad, 4700',
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());
    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
    expect(useCart.getState().items).toHaveLength(1);
  });

  it('shows sign-in prompt for guest users', async () => {
    useSession.setState({ status: 'guest', token: null, user: null });
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
    await renderScreen();
    expect(screen.getByText(copy.checkout.signInPrompt)).toBeTruthy();
    expect(placeOrderButton().props.accessibilityState.disabled).toBe(true);
  });
});
