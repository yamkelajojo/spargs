import type { NavigatorScreenParams } from '@react-navigation/native';
import type { ApiDispatchOutcome } from '../lib/types';

/**
 * The pager-backed Tabs screen accepts a nested `screen`/`params` selector
 * (used by `navigate('Tabs', { screen: 'Browse', params: { category } })`)
 * plus a flattened `category` that the pager writes back onto the route so
 * the shared page can read it.
 */
export type TabsParams = NavigatorScreenParams<CustomerTabParamList> & { category?: string };

export type RootStackParamList = {
  Onboarding: undefined;
  Tabs: TabsParams | undefined;
  ProductDetail: { slug: string; source?: 'direct' | 'feed' | 'home' | 'search' | 'recommendation' | 'saved' };
  Search: undefined;
  Auth: { intent?: 'checkout' | 'rider' } | undefined;
  StorePicker: undefined;
  Fuel: undefined;
  Checkout: undefined;
  OrderPlaced: { orderId: number; dispatch?: ApiDispatchOutcome };
  OrderDetail: { orderId: number; fromNotification?: boolean };
  SaleDetail: { slug: string };
  RiderHome: undefined;
  RiderOrderDetail: { orderId: number; fromNotification?: boolean };
  RiderNavigation: { orderId: number; storeName: string; deliveryLat?: number; deliveryLng?: number };
  RiderProfile: undefined;
  RiderHistory: undefined;
  RouteExplorer: {
    storeName: string;
    storeLat?: number;
    storeLng?: number;
    deliveryAddress?: string | null;
    deliveryLat?: number;
    deliveryLng?: number;
    distanceKm?: number;
    durationMinutes?: number;
    source?: string;
    geometry?: string | null;
    geometryPrecision?: 5 | 6;
  };
};

export type CustomerTabParamList = {
  Home: undefined;
  Browse: { category?: string } | undefined;
  Favorites: undefined;
  Cart: undefined;
  Account: undefined;
};
