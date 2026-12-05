import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react-native';
import { RootNavigator } from '../RootNavigator';
import { useSession } from '../../stores/session';
import { useNavigationSignal } from '../../stores/navigationSignal';
import { storage, STORAGE_KEYS } from '../../lib/storage';
import type { ApiUser } from '../../lib/types';

jest.mock('@react-navigation/native-stack', () => {
  const React = require('react');
  const registered: string[] = [];
  const collect = (node: unknown): void => {
    React.Children.toArray(node).forEach((child: unknown) => {
      const el = child as { props?: { name?: unknown; children?: unknown } } | null;
      if (!el || !el.props) return;
      if (typeof el.props.name === 'string') registered.push(el.props.name);
      if (el.props.children != null) collect(el.props.children);
    });
  };
  const Stack = {
    Navigator: ({ children }: { children?: React.ReactNode }) => {
      registered.length = 0;
      collect(children);
      return null;
    },
    Screen: () => null,
  };
  return {
    __registered: registered,
    createNativeStackNavigator: () => Stack,
  };
});

jest.mock('../../lib/storage', () => {
  const actual = jest.requireActual<typeof import('../../lib/storage')>('../../lib/storage');
  return {
    ...actual,
    storage: { get: jest.fn(), set: jest.fn(), remove: jest.fn() },
  };
});

jest.mock('../../features/onboarding/SplashScreen', () => ({
  SplashScreen: () => {
    const { Text } = require('react-native');
    const React = require('react');
    return React.createElement(Text, null, 'SPLASH');
  },
}));

jest.mock('../../features/onboarding/OnboardingScreen', () => ({
  OnboardingScreen: () => null,
}));
jest.mock('../../features/onboarding/AgeGateScreen', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  return {
    AgeGateScreen: ({ onVerified }: { onVerified: () => void }) =>
      React.createElement(
        Pressable,
        { onPress: onVerified, accessibilityRole: 'button', accessibilityLabel: 'CONFIRM_AGE' },
        React.createElement(Text, null, 'AGE_GATE'),
      ),
  };
});
jest.mock('../../features/store/StorePickerScreen', () => ({
  StorePickerScreen: () => null,
}));
jest.mock('../../features/auth/AuthScreen', () => ({ AuthScreen: () => null }));
jest.mock('../../features/checkout/CheckoutScreen', () => ({ CheckoutScreen: () => null }));
jest.mock('../../features/orders/OrderPlacedScreen', () => ({
  OrderPlacedScreen: () => null,
}));
jest.mock('../../features/orders/OrderDetailScreen', () => ({
  OrderDetailScreen: () => null,
}));
jest.mock('../../features/product/ProductDetailScreen', () => ({
  ProductDetailScreen: () => null,
}));
jest.mock('../../features/search/SearchScreen', () => ({ SearchScreen: () => null }));
jest.mock('../../features/rider/RiderHomeScreen', () => ({ RiderHomeScreen: () => null }));
jest.mock('../../features/rider/RiderOrderDetailScreen', () => ({
  RiderOrderDetailScreen: () => null,
}));
jest.mock('../../features/rider/RiderNavigationScreen', () => ({
  RiderNavigationScreen: () => null,
}));
jest.mock('../../features/rider/RiderLocationGate', () => ({
  RiderLocationGate: () => null,
}));
jest.mock('../CustomerTabs', () => ({ CustomerTabs: () => null }));

const stackModule = () =>
  require('@react-navigation/native-stack') as { __registered: string[] };

function mockStoredState({
  ageVerified = true,
  onboardingSeen = null,
}: { ageVerified?: boolean; onboardingSeen?: boolean | null } = {}) {
  (storage.get as jest.Mock).mockImplementation((key: string) => {
    if (key === STORAGE_KEYS.ageVerified) return Promise.resolve(ageVerified);
    if (key === STORAGE_KEYS.onboardingSeen) return Promise.resolve(onboardingSeen);
    return Promise.resolve(null);
  });
}

const customer: ApiUser = {
  id: 1,
  name: 'Anna',
  email: 'anna@example.com',
  phone: null,
  role: 'customer',
  rider: null,
};

const rider: ApiUser = {
  id: 2,
  name: 'Sipho',
  email: 'sipho@example.com',
  phone: null,
  role: 'rider',
  rider: { id: 5, vehicle_type: 'motorbike', is_available: true },
};

const CUSTOMER_STACK = [
  'Tabs',
  'ProductDetail',
  'Search',
  'SaleDetail',
  'Auth',
  'StorePicker',
  'Checkout',
  'OrderPlaced',
  'OrderDetail',
  'RouteExplorer',
];

beforeEach(() => {
  jest.clearAllMocks();
  stackModule().__registered.length = 0;
  useNavigationSignal.setState({ v: 0 });
});

test('renders only the splash while the session is booting', async () => {
  mockStoredState();
  useSession.setState({ status: 'boot', token: null, user: null });
  await render(<RootNavigator />);
  expect(screen.getByText('SPLASH')).toBeTruthy();
  expect(stackModule().__registered).toEqual([]);
});

test('first-time guests get the onboarding flow with Auth available as a modal', async () => {
  mockStoredState({ ageVerified: true, onboardingSeen: null });
  useSession.setState({ status: 'guest', token: null, user: null });

  await render(<RootNavigator />);
  await waitFor(() => expect(stackModule().__registered).toEqual(['Onboarding', 'Auth']));
  expect(screen.queryByText('SPLASH')).toBeNull();
});

test('returning guests skip onboarding straight to the customer stack', async () => {
  mockStoredState({ ageVerified: true, onboardingSeen: true });
  useSession.setState({ status: 'guest', token: null, user: null });

  await render(<RootNavigator />);
  await waitFor(() => expect(stackModule().__registered).toEqual(CUSTOMER_STACK));
});

test('unverified visitors see the age gate before onboarding', async () => {
  mockStoredState({ ageVerified: false });
  useSession.setState({ status: 'guest', token: null, user: null });

  await render(<RootNavigator />);

  await waitFor(() => expect(screen.getByText('AGE_GATE')).toBeTruthy());
  expect(stackModule().__registered).toEqual([]);
});

test('confirming the age gate stores the confirmation and continues', async () => {
  mockStoredState({ ageVerified: false });
  useSession.setState({ status: 'guest', token: null, user: null });

  await render(<RootNavigator />);
  await waitFor(() => expect(screen.getByText('AGE_GATE')).toBeTruthy());

  fireEvent.press(screen.getByLabelText('CONFIRM_AGE'));

  await waitFor(() => expect(storage.set).toHaveBeenCalledWith(STORAGE_KEYS.ageVerified, true));
  await waitFor(() => expect(stackModule().__registered).toEqual(['Onboarding', 'Auth']));
});

test('authenticated customers land on the full customer stack', async () => {
  mockStoredState();
  useSession.setState({ status: 'authenticated', token: 't', user: customer });
  await render(<RootNavigator />);
  await waitFor(() => expect(stackModule().__registered).toEqual(CUSTOMER_STACK));
});

test('riders are routed to the dedicated rider stack with no checkout screens', async () => {
  mockStoredState();
  useSession.setState({ status: 'authenticated', token: 't', user: rider });
  await render(<RootNavigator />);
  await waitFor(() =>
    expect(stackModule().__registered).toEqual(['RiderHome', 'RiderOrderDetail', 'RiderNavigation', 'RiderProfile', 'RiderHistory', 'RouteExplorer']),
  );
  expect(stackModule().__registered).not.toContain('Checkout');
});
