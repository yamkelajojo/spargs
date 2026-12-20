import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { CheckoutScreen } from '../CheckoutScreen';
import { fetchStores, placeOrder, validateFulfillment, validatePromotion } from '../../../lib/apiClient';
import { ApiError } from '../../../lib/api';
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
  validateFulfillment: jest.fn(),
  validatePromotion: jest.fn(),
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
  id: 1,
  name: 'Anna',
  email: 'anna@example.com',
  phone: null,
  role: 'customer',
  rider: null,
};

const testStore: ApiStore = {
  id: 3,
  name: 'Canna Collective Umgeni',
  slug: 'umgeni',
  delivery_radius_km: 8,
};

const product = (id: number, effective: number): ProductVO =>
  ({
    id,
    slug: `p${id}`,
    name: `Product ${id}`,
    description: null,
    unit: 'each',
    categoryId: 1,
    categoryName: 'Test Category',
    tags: [],
    images: [],
    basePriceCents: effective,
    salePriceCents: null,
    collectionPriceCents: null,
    effectivePriceCents: effective,
    brand: null,
    storageTip: null,
    keyPoints: [],
    isFeatured: false,
    isActive: true,
    stockLabel: '',
    storeCount: 0,
    stores: [],
  }) as ProductVO;

const catalog = [product(1, 3000), product(2, 2000)];

const coords = { latitude: -29.85, longitude: 31.02, usedFallback: false };
const kokstadAddress = 'Main Street, Kokstad, 4700';

const renderScreen = async () => render(<CheckoutScreen />, { wrapper: TestWrapper });

const placeOrderButton = () => screen.getByRole('button', { name: /place order/i });

/** Wait for the debounce + fulfillment validation to settle, then enable the button. */
const waitForButtonEnabled = () =>
  waitFor(() => {
    expect(placeOrderButton().props.accessibilityState.disabled).toBe(false);
  }, { timeout: 3000 });

beforeEach(() => {
  jest.clearAllMocks();
  mockUseProducts.mockReturnValue({ data: catalog, isLoading: false });
  mockUseAllProducts.mockReturnValue({ data: catalog, isLoading: false });
  (getDeliveryCoords as jest.Mock).mockResolvedValue(coords);
  (validateFulfillment as jest.Mock).mockResolvedValue({
    success: true,
    store: testStore,
  });
  useCart.setState({ items: [] });
  useSession.setState({ status: 'authenticated', token: 't', user: customer });
  useDeliveryStore.setState({ fulfillmentStore: testStore, stores: [testStore] });
});

describe('empty cart guard', () => {
  it('shows the empty state instead of the form when the cart has no lines', async () => {
    await renderScreen();
    expect(screen.getByText('Nothing to check out')).toBeTruthy();
  });
});

describe('summary and totals', () => {
  it('prices the order from live product prices across lines', async () => {
    useCart.setState({
      items: [
        { productId: '1', storeProductId: 11, quantity: 2 },
        { productId: '2', storeProductId: null, quantity: 1 },
      ],
    });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      kokstadAddress,
    );
    await waitFor(() => {
      expect(placeOrderButton().props.accessibilityState.disabled).toBe(false);
    });
    expect(screen.getByText(/Place order \u00B7 R 80.00/)).toBeTruthy();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

describe('submit gates', () => {
  beforeEach(() => {
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
  });

  it('keeps the button disabled while the address is too short', async () => {
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      'short',
    );
    expect(placeOrderButton().props.accessibilityState.disabled).toBe(true);
  });

  it('blocks guests with a sign-in prompt instead of submitting', async () => {
    useSession.setState({ status: 'guest', token: null, user: null });
    await renderScreen();
    expect(screen.getByText(copy.checkout.signInPrompt)).toBeTruthy();
    expect(placeOrderButton().props.accessibilityState.disabled).toBe(true);
  });

  it('does not validate or submit an unrecognized typed address without an explicit pin', async () => {
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      '12 Umgeni Road, Durban',
    );

    await waitFor(() => {
      expect(screen.getByText('Choose a Kokstad suggestion or use your current location.')).toBeTruthy();
    }, { timeout: 3000 });
    expect(validateFulfillment).not.toHaveBeenCalled();
    expect(placeOrder).not.toHaveBeenCalled();
    expect(placeOrderButton().props.accessibilityState.disabled).toBe(true);
  });

  it('sends the guest to Auth when they tap the sign-in prompt link', async () => {
    useSession.setState({ status: 'guest', token: null, user: null });
    await renderScreen();
    await fireEvent.press(screen.getByText(copy.checkout.signInToContinue));
    expect(mockNavigate).toHaveBeenCalledWith('Auth', { intent: 'checkout' });
  });

  it('shows an inability banner when no store can fulfill the order', async () => {
    useDeliveryStore.setState({ fulfillmentStore: null });
    (validateFulfillment as jest.Mock).mockResolvedValue({ success: false, reason: 'No store has these items in stock' });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      kokstadAddress,
    );
    // Validation is debounced; the banner appears once it settles.
    await waitFor(() => {
      expect(screen.getByText('No store has these items in stock')).toBeTruthy();
    }, { timeout: 3000 });
    expect(placeOrderButton().props.accessibilityState.disabled).toBe(true);
  });

  it('never adopts a bundled fallback store the backend cannot validate', async () => {
    useDeliveryStore.setState({ fulfillmentStore: null });
    (fetchStores as jest.Mock).mockResolvedValueOnce([]);
    (getDeliveryCoords as jest.Mock).mockResolvedValue({
      latitude: -26.1579,
      longitude: 28.0565,
      usedFallback: false,
    });
    (validateFulfillment as jest.Mock).mockResolvedValue({
      success: false,
      reason: 'Cannot fulfill order from any store',
    });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      kokstadAddress,
    );
    // The old Canna-era fallback catalog would have adopted a phantom store here
    // and hidden the error; only backend-validated stores may fulfil an order.
    await waitFor(() => {
      expect(screen.getByText('Cannot fulfill order from any store')).toBeTruthy();
    }, { timeout: 3000 });
  });

  it('shows the server reason when fulfillment validation returns an HTTP 422', async () => {
    useDeliveryStore.setState({ fulfillmentStore: null });
    (validateFulfillment as jest.Mock).mockRejectedValue(new ApiError(
      'Request failed (422)',
      422,
      { success: false, reason: 'No stores within delivery range' },
    ));
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      kokstadAddress,
    );
    await waitFor(() => {
      expect(screen.getByText('No stores within delivery range')).toBeTruthy();
    }, { timeout: 3000 });
  });
});

describe('placing the order', () => {
  const address = kokstadAddress;

  beforeEach(() => {
    useCart.setState({
      items: [
        { productId: '1', storeProductId: 11, quantity: 2 },
        { productId: '2', storeProductId: null, quantity: 1 },
      ],
    });
    (placeOrder as jest.Mock).mockResolvedValue({
      data: { id: 9 },
      dispatch: { status: 'assigned', rider_id: 7, store_id: 3 },
    });
  });

  it('maps cart lines into api items with trimmed fields and coordinates', async () => {
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      `  ${address}  `,
    );
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryNotesPlaceholder),
      '  gate code 4444  ',
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());
    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
    expect(placeOrder).toHaveBeenCalledTimes(1);
    const payload = (placeOrder as jest.Mock).mock.calls[0][0];
    expect(payload.items).toEqual([
      { product_id: 1, quantity: 2 },
      { product_id: 2, quantity: 1 },
    ]);
    expect(payload.delivery_address).toBe(address);
    expect(payload.delivery_notes).toBe('gate code 4444');
    expect(payload.delivery_latitude).toBe(-30.5480759);
    expect(payload.delivery_longitude).toBe(29.4247842);
    expect(payload.payment_method).toBe('cash_on_delivery');
  });

  it('navigates to OrderPlaced with the order id and dispatch outcome', async () => {
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      address,
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('OrderPlaced', {
      orderId: 9,
      dispatch: { status: 'assigned', rider_id: 7, store_id: 3 },
    }));
  });

  it('clears the cart after a successful dispatch', async () => {
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      address,
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());
    await waitFor(() => expect(useCart.getState().items).toHaveLength(0));
  });

  it('keeps the cart and warns when dispatch is retrying so the customer can re-submit', async () => {
    (placeOrder as jest.Mock).mockResolvedValue({
      data: { id: 10 },
      dispatch: { status: 'retrying' },
    });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      address,
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());

    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
    expect(useCart.getState().items).toHaveLength(2);
    expect(mockReplace).toHaveBeenCalledWith('OrderPlaced', expect.objectContaining({ orderId: 10 }));
  });

  it('keeps the cart on a cancelled dispatch too', async () => {
    (placeOrder as jest.Mock).mockResolvedValue({
      data: { id: 11 },
      dispatch: { status: 'cancelled' },
    });
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      address,
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());

    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
    expect(useCart.getState().items).toHaveLength(2);
  });

  it('surfaces server error messages without clearing the cart', async () => {
    (placeOrder as jest.Mock).mockRejectedValue(new Error('Store cannot deliver to that address'));
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      address,
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());

    await waitFor(() => expect(screen.queryByText('Store cannot deliver to that address')).toBeTruthy());
    expect(mockReplace).not.toHaveBeenCalled();
    expect(useCart.getState().items).toHaveLength(2);
  });

  it('falls back to a generic message for non-Error rejections', async () => {
    (placeOrder as jest.Mock).mockRejectedValue('boom');
    await renderScreen();
    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      address,
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());

    await waitFor(() => expect(screen.queryByText('Could not place the order.')).toBeTruthy());
  });

  it('uses the explicitly requested current-location coordinates', async () => {
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: /use my current location/i }));
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());

    await waitFor(() => expect(placeOrder).toHaveBeenCalled());
    const payload = (placeOrder as jest.Mock).mock.calls[0][0];
    expect(payload.delivery_latitude).toBe(coords.latitude);
    expect(payload.delivery_longitude).toBe(coords.longitude);
  });
});

describe('location fallback', () => {
  it('does not request device location until the customer asks to use it', async () => {
    await renderScreen();
    expect(getDeliveryCoords).not.toHaveBeenCalled();
  });

  it('warns when the customer explicitly uses the fallback location', async () => {
    (getDeliveryCoords as jest.Mock).mockResolvedValue({
      latitude: -30.5472,
      longitude: 29.4244,
      usedFallback: true,
    });
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });
    await renderScreen();
    await fireEvent.press(screen.getByRole('button', { name: /use my current location/i }));
    await waitFor(() => expect(screen.queryByText(copy.checkout.locationFallback)).toBeTruthy());
  });
});

describe('promotion code', () => {
  it('quotes a code, shows the discount and sends it with the order', async () => {
    (validatePromotion as jest.Mock).mockResolvedValue({
      valid: true,
      discount_type: 'fixed',
      discount_value: 5,
      discount_cents: 500,
      new_total_cents: 5500,
      code: 'SAVE5',
    });
    (placeOrder as jest.Mock).mockResolvedValue({
      data: { id: 9 },
      dispatch: { status: 'assigned' },
    });
    useCart.setState({ items: [{ productId: '1', storeProductId: 11, quantity: 2 }] });

    await renderScreen();
    await fireEvent.changeText(screen.getByPlaceholderText('Promo code'), 'save5');
    await fireEvent.press(screen.getByRole('button', { name: /apply/i }));

    expect(await screen.findByText('Code SAVE5')).toBeTruthy();
    expect(validatePromotion).toHaveBeenCalledWith({ code: 'save5', subtotal_cents: 6000 });

    await fireEvent.changeText(
      screen.getByPlaceholderText(copy.checkout.deliveryAddressPlaceholder),
      kokstadAddress,
    );
    await waitForButtonEnabled();
    await fireEvent.press(placeOrderButton());

    await waitFor(() => expect(placeOrder).toHaveBeenCalledWith(
      expect.objectContaining({ promotion_code: 'SAVE5' }),
    ));
  });
});
