import React from 'react';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react-native';
import { BrowseScreen } from '../BrowseScreen';
import { useCart } from '../../cart/store';
import { useDeliveryStore } from '../../../stores/deliveryStore';
import { TestWrapper } from '../../../test/utils';
import type { ApiCategory, ApiStore } from '../../../lib/types';
import type { ProductVO } from '../../../lib/product';

const mockUseCategories = jest.fn();
const mockUseInfiniteProducts = jest.fn();
jest.mock('../hooks', () => ({
  useCategories: () => mockUseCategories(),
  useInfiniteProducts: (params: unknown) => mockUseInfiniteProducts(params),
}));

jest.mock('../ProductSummaryModal', () => ({
  ProductSummaryModal: ({ product, onClose }: { product: { name: string }; onClose: () => void }) => {
    const React = require('react');
    const { Text, View } = require('react-native');
    const Tactile =
      require('../../../components/shared/TactilePressable').TactilePressable;
    return React.createElement(
      View,
      null,
      React.createElement(Text, null, `SUMMARY:${product.name}`),
      React.createElement(
        Tactile,
        { accessibilityRole: 'button', onPress: onClose, testID: 'close-summary' },
        React.createElement(Text, null, 'CLOSE_SUMMARY'),
      ),
    );
  },
}));

const mockNavigate = jest.fn();
// Mutable so a test can simulate a category arriving via route params while
// the Browse screen stays mounted.
const mockRoute = { params: undefined as undefined | { category?: string } };
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
  useRoute: () => ({ params: mockRoute.params }),
}));

const categories: ApiCategory[] = [{ id: 4, name: 'Fresh', slug: 'fresh', sort_order: 1 }];

const vo = (id: number, name: string): ProductVO =>
  ({
    id,
    slug: `slug-${id}`,
    name,
    description: null,
    unit: 'each',
    categoryId: 4,
    categoryName: 'Fresh',
    tags: [],
    images: [],
    basePriceCents: 2500,
    salePriceCents: null,
    collectionPriceCents: null,
    effectivePriceCents: 2500,
    brand: null,
    storageTip: null,
    keyPoints: [],
    isFeatured: false,
    isActive: true,
    stockLabel: '',
    storeCount: 0,
    stores: [],
  }) as ProductVO;

const products = [vo(101, 'Spinach'), vo(102, 'Milk')];

const store: ApiStore = { id: 5, name: 'Canna Collective Umgeni', slug: 'u', delivery_radius_km: 8 };

beforeEach(() => {
  jest.clearAllMocks();
  mockRoute.params = undefined;
  mockUseCategories.mockReturnValue({ data: categories });
  mockUseInfiniteProducts.mockReturnValue({ data: { pages: [{ products }], pageParams: [undefined] }, isLoading: false, hasNextPage: false, fetchNextPage: jest.fn() });
  useCart.setState({ items: [] });
  useDeliveryStore.setState({ fulfillmentStore: store, stores: [store] });
});

const renderBrowse = async () => render(<BrowseScreen />, { wrapper: TestWrapper });

describe('catalog browsing', () => {
  it('renders every product card from the active store catalogue', async () => {
    await renderBrowse();
    expect(screen.getByText('Spinach')).toBeTruthy();
    expect(screen.getByText('Milk')).toBeTruthy();
  });

  it('requests products scoped to the selected store by default', async () => {
    await renderBrowse();
    expect(mockUseInfiniteProducts).toHaveBeenCalledWith(
      expect.objectContaining({ category: undefined, storeId: 5 }),
    );
  });

  it('filters by a category rail selection', async () => {
    await renderBrowse();
    await fireEvent.press(screen.getByRole('button', { name: 'Fresh' }));
    expect(mockUseInfiniteProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: 'fresh' }),
    );
  });

  it('returns to all products when All is pressed', async () => {
    await renderBrowse();
    await fireEvent.press(screen.getByRole('button', { name: 'Fresh' }));
    await fireEvent.press(screen.getByRole('button', { name: 'All' }));
    expect(mockUseInfiniteProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: undefined }),
    );
  });

  it('shows an empty note once loading finishes with no products', async () => {
    mockUseInfiniteProducts.mockReturnValue({ data: { pages: [], pageParams: [] }, isLoading: true, hasNextPage: false, fetchNextPage: jest.fn() });
    await renderBrowse();
    expect(screen.queryByText('No products here yet.')).toBeNull();

    mockUseInfiniteProducts.mockReturnValue({ data: { pages: [], pageParams: [] }, isLoading: false, hasNextPage: false, fetchNextPage: jest.fn() });
    await renderBrowse();
    expect(screen.getByText('No products here yet.')).toBeTruthy();
  });
});

describe('add-to-cart flow from the grid', () => {
  it('swaps the Add button for a stepper once the product is in the cart', async () => {
    await renderBrowse();
    expect(useCart.getState().items).toHaveLength(0);
    await fireEvent.press(screen.getAllByText('Add +')[0]);
    expect(useCart.getState().items).toEqual([
      { productId: '101', storeProductId: null, quantity: 1 },
    ]);
    expect(screen.getByTestId('stepper-increase')).toBeTruthy();
    expect(screen.getByTestId('stepper-decrease')).toBeTruthy();
  });

  it('steps quantity up and down through the stepper, removing the line at zero', async () => {
    await renderBrowse();
    await fireEvent.press(screen.getAllByText('Add +')[1]);
    await fireEvent.press(screen.getByTestId('stepper-increase'));
    expect(useCart.getState().items[0].quantity).toBe(2);

    await fireEvent.press(screen.getByTestId('stepper-decrease'));
    expect(useCart.getState().items[0].quantity).toBe(1);

    await fireEvent.press(screen.getByTestId('stepper-decrease'));
    expect(useCart.getState().items).toHaveLength(0);
    expect(screen.getAllByText('Add +')).toHaveLength(2);
  });

  it('keeps quantities independent per product', async () => {
    await renderBrowse();
    await fireEvent.press(screen.getAllByText('Add +')[0]);
    await fireEvent.press(screen.getByTestId('stepper-increase'));

    await fireEvent.press(screen.getAllByText('Add +')[0]);
    const items = useCart.getState().items;
    expect(items.find((i) => i.productId === '101')?.quantity).toBe(2);
    expect(items.find((i) => i.productId === '102')?.quantity).toBe(1);
  });
});

describe('product detail hand-off', () => {
  it('navigates to ProductDetail with the product slug when the card is tapped', async () => {
    await renderBrowse();
    await fireEvent.press(screen.getByLabelText('Spinach'));
    expect(mockNavigate).toHaveBeenCalledWith('ProductDetail', { slug: 'slug-101', source: 'feed' });
  });
});

describe('quick summary popup', () => {
  it('opens from the price badge and closes again', async () => {
    await renderBrowse();
    expect(screen.queryByText(/SUMMARY:/)).toBeNull();

    await fireEvent.press(screen.getByTestId('summary-trigger-101'));
    expect(await screen.findByText('SUMMARY:Spinach')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('close-summary'));
    expect(screen.queryByText(/SUMMARY:/)).toBeNull();
  });
});

describe('browse search/filter retention across navigation', () => {
  // The Browse tab stays mounted under the native stack: opening a product
  // pushes ProductDetail over it, and back pops it. These tests pin the state
  // survival that architecture relies on, so a future reset-on-focus effect
  // cannot silently reintroduce "start over".
  const advance = (ms: number) => act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });

  it('keeps the typed search and category when the retained screen re-renders after product push/back', async () => {
    const { rerender } = await renderBrowse();
    const input = screen.getByPlaceholderText('Search products...');

    await act(async () => {
      fireEvent.changeText(input, 'milk');
    });
    await advance(350);
    expect(mockUseInfiniteProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'milk' }),
    );

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: 'Fresh' }));
    });
    expect(mockUseInfiniteProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'milk', category: 'fresh' }),
    );

    // Simulate the covering ProductDetail (and any 1L→2L variant pushes)
    // popping back: React re-renders the same BrowseScreen instance.
    rerender(<BrowseScreen />);

    expect(screen.getByPlaceholderText('Search products...').props.value).toBe('milk');
    expect(mockUseInfiniteProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'milk', category: 'fresh' }),
    );
  });

  it('applies a category arriving through route params without clearing the typed search', async () => {
    const { rerender } = await renderBrowse();
    const input = screen.getByPlaceholderText('Search products...');

    await act(async () => {
      fireEvent.changeText(input, 'milk');
    });
    await advance(350);

    // A Home category tile navigates the already-mounted Browse tab with params.
    mockRoute.params = { category: 'fresh' };
    rerender(<BrowseScreen />);

    await waitFor(() =>
      expect(mockUseInfiniteProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'milk', category: 'fresh' }),
      ),
    );
    expect(screen.getByPlaceholderText('Search products...').props.value).toBe('milk');
  });
});
