import { createApiClient, type ApiClient, type QueryParams, type RetryOptions } from './api';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { storage, STORAGE_KEYS } from './storage';
import { isOnline } from './networkStatus';
import type { ApiAuthResponse, ApiCartSyncResponse, ApiCategory, ApiOrder, ApiPagination, ApiPlaceOrderResponse, ApiProduct, ApiRiderLocation, ApiRiderTrail, ApiStore, ApiUser, ApiFulfillmentValidateResponse, ApiNearestStoreResponse, ApiRouteResponse, ApiRouteGeometryResponse, ApiBanner, ApiFulfilmentMethod, ApiUserAddress, ApiAddressInput, ApiPricingConfig, ApiDispatchStatus } from './types';
import Constants from 'expo-constants';

// Default fallback - user MUST configure this for their physical device
// 10.0.2.2 only works on Android emulator
const DEFAULT_API_URL = 'http://10.0.2.2:8000/api';

/** Endpoints are joined with `/...`, so a trailing slash would produce `//`. */
function normaliseApiBaseUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return DEFAULT_API_URL;
  return trimmed.replace(/\/+$/, '');
}

/**
 * Host part of a manifest value. Handles full URLs (`exp://192.168.0.5:8081`),
 * `host:port` pairs and bracketed IPv6 literals (`[fe80::1]:8081`).
 */
function extractHost(raw: string): string | null {
  if (raw.includes('://')) {
    try {
      return new URL(raw).hostname || null;
    } catch {
      return null;
    }
  }
  if (raw.startsWith('[')) {
    const end = raw.indexOf(']');
    return end > 1 ? raw.slice(1, end) : null;
  }
  return raw.split(':')[0] || null;
}

/** Reject loopback/emulator-only hosts: they are meaningless from a device. */
function isUsableRemoteHost(host: string): boolean {
  const lower = host.toLowerCase();
  if (lower === 'localhost' || lower === '127.0.0.1' || lower === '::1' || lower === '10.0.2.2') {
    return false;
  }
  // Require a dotted IPv4/hostname or an IPv6 literal with colons.
  return host.includes('.') || host.includes(':');
}

/** Build `host:port`, keeping IPv6 literals bracketed inside a URL authority. */
function formatHostPort(host: string, port: number): string {
  return host.includes(':') ? `[${host}]:${port}` : `${host}:${port}`;
}

/**
 * Extract the Metro bundler host IP from the Expo manifest.
 * When running via `exp://192.168.x.x:8081`, the manifest contains the host.
 * Returns the IP address or null if not detectable.
 * Supports both legacy Constants.manifest (SDK <53) and Constants.expoConfig (SDK 54+).
 */
function getMetroHostIp(): string | null {
  try {
    const candidates: (string | undefined)[] = [
      // SDK <53 legacy
      (Constants as any).manifest?.debuggerHost,
      (Constants as any).manifest?.hostUri,
      (Constants as any).manifest?.bundleUrl,
      // SDK 54+ via expoConfig
      (Constants as any).expoConfig?.hostUri,
      (Constants as any).expoConfig?.extra?.hostUri,
      // manifest2 (Expo Go)
      (Constants as any).manifest2?.extra?.expoGo?.debuggerHost,
      (Constants as any).manifest2?.extra?.expoGo?.developer?.host,
    ];

    for (const raw of candidates) {
      if (!raw) continue;
      const host = extractHost(raw);
      if (host && isUsableRemoteHost(host)) {
        return host;
      }
    }
  } catch {}
  return null;
}

/**
 * Auto-detect the API base URL.
 * Priority:
 * 1. Stored user preference (AsyncStorage)
 * 2. Auto-detected from Metro host (physical device) — preferred on device
 * 3. EXPO_PUBLIC_API_URL env var
 * 4. Platform-specific defaults (emulator/simulator)
 *
 * Note: EXPO_PUBLIC_API_URL is intentionally AFTER metro detection so that
 * `http://10.0.2.2:8000/api` (emulator-only) doesn't break physical devices.
 * If EXPO_PUBLIC_API_URL is a LAN IP (192.168.x.x) it will still be used as fallback.
 */
async function getConfiguredApiUrl(): Promise<string> {
  // 1. Check stored preference
  try {
    const stored = await storage.get<string>(STORAGE_KEYS.apiBaseUrl);
    if (stored) return stored;
  } catch {}

  // 2. Web: absolute dev-machine URLs (Metro host, localhost, 10.0.2.2) are
  // meaningless from a remote browser. Default to a same-origin `/api` base —
  // works behind the device-simulator proxy and any deployment that serves
  // the API under the same origin. EXPO_PUBLIC_API_URL overrides for
  // standalone web deployments that host the API elsewhere.
  if (Platform.OS === 'web') {
    return process.env.EXPO_PUBLIC_API_URL || '/api';
  }

  // 3. Auto-detect from Metro host (physical device) — must run before env var
  const metroIp = getMetroHostIp();
  if (metroIp) {
    console.log('[API] Auto-detected Metro host:', metroIp);
    return normaliseApiBaseUrl(`http://${formatHostPort(metroIp, 8000)}/api`);
  }

  // 4. Check env var (fallback if auto-detect failed)
  if (process.env.EXPO_PUBLIC_API_URL) {
    return normaliseApiBaseUrl(process.env.EXPO_PUBLIC_API_URL);
  }

  // 5. Platform-specific defaults
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000/api'; // Android emulator
  }
  if (Platform.OS === 'ios') {
    return 'http://localhost:8000/api'; // iOS simulator
  }

  // 6. Fallback
  return DEFAULT_API_URL;
}

export async function setApiBaseUrl(url: string): Promise<void> {
  const normalised = normaliseApiBaseUrl(url);
  await storage.set(STORAGE_KEYS.apiBaseUrl, normalised);
  // Rebuild the client so the next request actually uses the new origin
  // instead of the one captured when the app booted.
  await resetApiClient();
}

export async function getApiBaseUrl(): Promise<string> {
  return getApiBaseUrlPromise();
}

// Lazy initialization - will be resolved on first API call
let apiBaseUrlPromise: Promise<string> | null = null;
// Resolved base, mirrored synchronously once the first lookup completes so
// render-path code (product imagery) can normalise media URLs without
// awaiting — see lib/media.ts.
let resolvedApiBaseUrl: string | null = null;
function getApiBaseUrlPromise(): Promise<string> {
  if (!apiBaseUrlPromise) {
    apiBaseUrlPromise = getConfiguredApiUrl()
      .then((url) => {
        const normalised = normaliseApiBaseUrl(url);
        resolvedApiBaseUrl = normalised;
        return normalised;
      })
      .catch((error) => {
        // A rejected promise would otherwise be cached forever, poisoning
        // every later request. Clear it so the next call can retry.
        apiBaseUrlPromise = null;
        throw error;
      });
  }
  return apiBaseUrlPromise;
}

/**
 * The API base resolved by the first lookup, or null before that. Render
 * paths use this to rebuild media URLs against the origin the app actually
 * talks to; null means "leave the URL alone".
 */
export function getResolvedApiBaseUrlSync(): string | null {
  return resolvedApiBaseUrl;
}

const TOKEN_KEY = 'spargs.auth.token';

// expo-secure-store has no web implementation, so the auth token falls back
// to AsyncStorage (storage) on web.
export const tokenStorage =
  Platform.OS === 'web'
    ? {
        async get(): Promise<string | null> {
          return storage.get<string>(TOKEN_KEY);
        },
        async set(token: string): Promise<void> {
          await storage.set(TOKEN_KEY, token);
        },
        async clear(): Promise<void> {
          await storage.remove(TOKEN_KEY);
        },
      }
    : {
        async get(): Promise<string | null> {
          return SecureStore.getItemAsync(TOKEN_KEY);
        },
        async set(token: string): Promise<void> {
          await SecureStore.setItemAsync(TOKEN_KEY, token);
        },
        async clear(): Promise<void> {
          await SecureStore.deleteItemAsync(TOKEN_KEY);
        },
      };

// Mutable bearer token, kept in sync by the session store on login/logout/boot.
let currentToken: string | null = null;
let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

export function setAuthToken(token: string | null): void {
  currentToken = token;
}

async function refreshAccessToken(): Promise<string | null> {
  // If already refreshing, wait for the existing refresh
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const token = await tokenStorage.get();
      if (!token) return null;

      // Call the refresh endpoint
      const baseUrl = await getApiBaseUrlPromise();
      const response = await fetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      const newToken = data.token ?? data.access_token ?? null;

      if (newToken) {
        currentToken = newToken;
        await tokenStorage.set(newToken);
      }
      return newToken;
    } catch {
      return null;
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler = () => {};

export function setUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorized = handler;
}

let client: ApiClient | null = null;

export async function getApi(): Promise<ApiClient> {
  if (!client) {
    const baseUrl = await getApiBaseUrlPromise();
    client = createApiClient({
      baseUrl,
      getToken: () => currentToken,
      onUnauthorized: async () => {
        // Try to refresh token on 401; if it fails, sign the user out.
        const newToken = await refreshAccessToken();
        if (!newToken) {
          onUnauthorized();
        }
      },
      retryOptions: {
        maxRetries: 3,
        baseDelayMs: 500,
        maxDelayMs: 5000,
      },
      requestTimeoutMs: 30_000,
      isOnline,
    });
  }
  return client;
}

// Reset client when API URL changes. Resolution stays lazy: the next request
// re-reads storage, so a reset never bakes in whatever config existed at the
// moment of the reset (and tests can reset between cases without side effects).
export async function resetApiClient(): Promise<void> {
  client = null;
  apiBaseUrlPromise = null;
  resolvedApiBaseUrl = null;
}

// Force token refresh (call after successful login or when needed)
export async function forceTokenRefresh(): Promise<string | null> {
  return refreshAccessToken();
}

// ---- Auth endpoints ----

export async function login(email: string, password: string): Promise<ApiAuthResponse> {
  const api = await getApi();
  return api.post<ApiAuthResponse>('/auth/login', { email, password }, false);
}

export async function register(
  name: string,
  email: string,
  password: string,
  dateOfBirth: string,
  phone?: string,
): Promise<ApiAuthResponse> {
  const api = await getApi();
  return api.post<ApiAuthResponse>(
    '/auth/register',
    {
      name,
      email,
      password,
      password_confirmation: password,
      date_of_birth: dateOfBirth,
      phone,
    },
    false,
  );
}

export async function registerRider(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  vehicle_type?: string;
  store_id?: number;
  banking_details?: Record<string, unknown>;
}): Promise<ApiAuthResponse> {
  const api = await getApi();
  return api.post<ApiAuthResponse>(
    '/auth/register/rider',
    { ...input, password_confirmation: input.password },
    false,
  );
}

export async function fetchCurrentUser(): Promise<ApiUser> {
  const api = await getApi();
  const res = await api.get<{ user: ApiUser }>('/auth/user', undefined, true);
  return res.user;
}

// ---- Public catalog ----

export async function fetchCategories(): Promise<ApiCategory[]> {
  const api = await getApi();
  const res = await api.get<{ data: ApiCategory[] }>('/categories', undefined, false);
  return res.data;
}

export async function fetchProducts(params: QueryParams): Promise<ApiPagination<ApiProduct>> {
  const api = await getApi();
  return api.get<ApiPagination<ApiProduct>>('/products', params, false);
}

/** Fetch ALL products across all pages (for cart, search, etc.) */
export async function fetchAllProducts(params: Omit<QueryParams, 'page'> = {}): Promise<ApiProduct[]> {
  const api = await getApi();
  const perPage = 100;
  const maxPages = 50; // Safety limit to prevent infinite loops on misconfigured API
  const byId = new Map<number, ApiProduct>();
  let page = 1;

  for (;;) {
    const result = await api.get<ApiPagination<ApiProduct>>('/products', {
      ...params,
      page,
      per_page: perPage,
    }, false);

    // Dedupe by id: rows shift between pages when the catalogue changes
    // mid-walk, so the same product can arrive on two pages.
    for (const product of result.data) byId.set(product.id, product);

    const lastPage = Number(result.last_page);
    if (result.data.length === 0 || !Number.isFinite(lastPage) || page >= lastPage) break;

    if (page >= maxPages) {
      // Never truncate silently: a product missing from this list prices as
      // R0 in the cart.
      console.warn(`[products] catalogue exceeds ${maxPages * perPage} items; returning a partial list`);
      break;
    }

    page++;
  }

  return [...byId.values()];
}

export async function fetchProductBySlug(slug: string): Promise<ApiProduct> {
  const api = await getApi();
  const res = await api.get<{ data: ApiProduct }>(`/products/${slug}`, undefined, false);
  return res.data;
}

export async function fetchRelatedProducts(slug: string): Promise<ApiProduct[]> {
  const api = await getApi();
  const res = await api.get<{ data: ApiProduct[] }>(`/products/${slug}/related`, undefined, false);
  return res.data;
}

export async function fetchPricing(): Promise<ApiPricingConfig> {
  const api = await getApi();
  const res = await api.get<{ data: ApiPricingConfig }>('/pricing', undefined, false);
  return res.data;
}

export async function fetchFuelBoard(): Promise<import('./types').ApiFuelBoard> {
  const api = await getApi();
  const res = await api.get<{ data: import('./types').ApiFuelBoard }>('/fuel/prices', undefined, false);
  return res.data;
}

export async function fetchStores(): Promise<ApiStore[]> {
  const api = await getApi();
  const res = await api.get<ApiStore[] | { data: ApiStore[] }>('/stores', undefined, false);
  return Array.isArray(res) ? res : res.data;
}

export async function fetchSpecials(params: QueryParams): Promise<ApiPagination<ApiProduct>> {
  const api = await getApi();
  return api.get<ApiPagination<ApiProduct>>('/specials', params, false);
}

// ---- Orders ----

export async function fetchOrders(): Promise<ApiOrder[]> {
  const api = await getApi();
  const res = await api.get<{ data: ApiOrder[] }>('/orders', undefined, true);
  return res.data;
}

export async function fetchOrder(id: number | string): Promise<ApiOrder> {
  const api = await getApi();
  const res = await api.get<{ data: ApiOrder }>(`/orders/${id}`, undefined, true);
  return res.data;
}

export async function placeOrder(input: {
  items: { product_id: number; quantity: number }[];
  fulfilment_method?: ApiFulfilmentMethod;
  service?: 'grocery' | 'nxiba';
  pickup_point?: 'store_counter';
  store_id?: number;
  delivery_address?: string;
  delivery_latitude?: number;
  delivery_longitude?: number;
  delivery_notes?: string;
  payment_method?: 'cash_on_delivery' | 'card' | 'ozow' | 'payfast';
  promotion_code?: string;
  /** 18+ confirmation; required by the API for age-restricted (Sella) items. */
  age_confirmed?: boolean;
  /** Reused across retries of one checkout attempt so the API replays, not duplicates. */
  idempotency_key?: string;
}): Promise<ApiPlaceOrderResponse> {
  const api = await getApi();
  return api.post<ApiPlaceOrderResponse>('/orders', input, true);
}

export async function createCheckoutPaymentIntent(orderId: number, key: string, testOutcome?: 'success' | 'decline'): Promise<{ data: { provider_intent_id: string; client_secret: string } }> {
  const api = await getApi();
  return api.post('/payments/intent', { order_id: orderId, idempotency_key: key, ...(testOutcome ? { test_outcome: testOutcome } : {}) }, true);
}

export async function confirmCheckoutPayment(intentId: string, clientSecret: string): Promise<{ data: { status: string; last_error?: string | null }; dispatch?: { status: ApiDispatchStatus; rider_id?: number | null; store_id?: number | null } }> {
  const api = await getApi();
  return api.post('/payments/confirm', { payment_intent_id: intentId, client_secret: clientSecret }, true);
}

export interface ApiPromotionQuote {
  valid: true;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  discount_cents: number;
  new_total_cents: number;
  code: string;
}

/**
 * Quotes a promotion against a subtotal. Side-effect free: the code is only
 * redeemed when the order is placed, so abandoning checkout never burns a use.
 */
export async function validatePromotion(input: { code: string; subtotal_cents: number }): Promise<ApiPromotionQuote> {
  const api = await getApi();
  return api.post<ApiPromotionQuote>('/promotions/validate', input, true);
}

// ---- Address book ----

export async function fetchAddresses(): Promise<ApiUserAddress[]> {
  const api = await getApi();
  const res = await api.get<{ data: ApiUserAddress[] }>('/addresses', undefined, true);
  return res.data;
}

export async function createAddress(input: ApiAddressInput): Promise<ApiUserAddress> {
  const api = await getApi();
  const res = await api.post<{ data: ApiUserAddress }>('/addresses', input, true);
  return res.data;
}

export async function updateAddress(id: number, input: Partial<ApiAddressInput>): Promise<ApiUserAddress> {
  const api = await getApi();
  const res = await api.put<{ data: ApiUserAddress }>(`/addresses/${id}`, input, true);
  return res.data;
}

export async function deleteAddress(id: number): Promise<void> {
  const api = await getApi();
  await api.delete(`/addresses/${id}`, true);
}

export async function syncCart(items: { product_id: number; quantity: number }[]): Promise<ApiCartSyncResponse> {
  const api = await getApi();
  return api.post<ApiCartSyncResponse>('/cart/sync', { items }, true);
}

export async function cancelOrder(id: number | string, reason: string): Promise<ApiOrder> {
  const api = await getApi();
  const res = await api.post<{ data: ApiOrder }>(`/orders/${id}/cancel`, { reason }, true);
  return res.data;
}

export async function confirmDelivery(id: number | string): Promise<ApiOrder> {
  const api = await getApi();
  const res = await api.post<{ data: ApiOrder }>(`/orders/${id}/confirm`, {}, true);
  return res.data;
}

export async function reviewOrder(id: number | string, rating: number, comment?: string): Promise<ApiOrder> {
  const api = await getApi();
  const res = await api.post<{ data: ApiOrder }>(`/orders/${id}/review`, { rating, comment }, true);
  return res.data;
}

export async function fetchOrderRiderLocation(orderId: number | string): Promise<ApiRiderLocation | null> {
  const api = await getApi();
  const res = await api.get<{ data: ApiRiderLocation | null }>(`/orders/${orderId}/rider-location`, undefined, true);
  return res.data;
}

export async function fetchOrderRiderTrail(orderId: number | string): Promise<ApiRiderTrail | null> {
  const api = await getApi();
  const res = await api.get<{ data: ApiRiderTrail | null }>(`/orders/${orderId}/rider-trail`, undefined, true);
  return res.data;
}

/** Download the rider trail as a raw GPX 1.1 XML document (authenticated). */
export async function downloadOrderRiderTrailGpx(orderId: number | string): Promise<string> {
  const api = await getApi();
  return api.getText(`/orders/${orderId}/rider-trail/gpx`, undefined, true);
}

// ---- Rider ----

export async function toggleAvailability(): Promise<{ message: string }> {
  const api = await getApi();
  return api.post<{ message: string }>('/rider/toggle-availability', {}, true);
}

export async function fetchAvailableOrders(): Promise<ApiOrder[]> {
  const api = await getApi();
  const res = await api.get<{ data: ApiOrder[] }>('/rider/available-orders', undefined, true);
  return res?.data ?? [];
}

export async function claimOrder(id: number | string): Promise<ApiOrder> {
  const api = await getApi();
  const res = await api.post<{ data: ApiOrder }>(`/rider/claim/${id}`, {}, true);
  return res.data;
}

export async function fetchActiveDeliveries(): Promise<ApiOrder[]> {
  const api = await getApi();
  const res = await api.get<{ data: ApiOrder[] }>('/rider/active-deliveries', undefined, true);
  return res?.data ?? [];
}

export async function markItemsBought(id: number | string, itemIds: number[]): Promise<ApiOrder> {
  const api = await getApi();
  const res = await api.post<{ data: ApiOrder }>(`/rider/items-bought/${id}`, { item_ids: itemIds }, true);
  return res.data;
}

export async function markOutForDelivery(id: number | string): Promise<ApiOrder> {
  const api = await getApi();
  const res = await api.post<{ data: ApiOrder }>(`/rider/out-for-delivery/${id}`, {}, true);
  return res.data;
}

export async function markDelivered(id: number | string): Promise<ApiOrder> {
  const api = await getApi();
  const res = await api.post<{ data: ApiOrder }>(`/rider/delivered/${id}`, {}, true);
  return res.data;
}

export async function fetchRiderStats(): Promise<{ total_deliveries: number; average_rating: number | null; xp: number; level: number }> {
  const api = await getApi();
  const res = await api.get<{
    data: { total_deliveries: number; average_rating: number | null; xp: number; level: number };
  }>('/rider/stats', undefined, true);
  return res.data;
}

export async function fetchRiderProfile(): Promise<{
  id: number;
  user_id: number;
  store_id: number | null;
  vehicle_type: string | null;
  license_plate: string | null;
  is_available: boolean;
  is_approved: boolean;
  approved_at: string | null;
  is_suspended: boolean;
  suspended_at: string | null;
  max_radius_km: number;
  banking_details: unknown;
  xp: number;
  level: number;
  total_deliveries: number;
  average_rating: number | null;
  store: { id: number; name: string; slug: string } | null;
  created_at: string;
}> {
  const api = await getApi();
  const res = await api.get<{ data: ReturnType<typeof fetchRiderProfile> }>('/rider/profile', undefined, true);
  return res.data;
}

export async function fetchRiderHistory(): Promise<ApiOrder[]> {
  const api = await getApi();
  const res = await api.get<{ data: ApiOrder[] }>('/rider/history', undefined, true);
  return res.data;
}

export async function sendRiderLocation(latitude: number, longitude: number, accuracy?: number, orderIds: number[] = []): Promise<{ message: string }> {
  const api = await getApi();
  return api.post<{ message: string }>('/rider/location', { latitude, longitude, accuracy, order_ids: orderIds }, true);
}

// ---- Fulfillment ----

export interface FulfillmentValidateInput {
  items: { product_id: number; quantity: number }[];
  latitude: number;
  longitude: number;
  service?: 'grocery';
}

export async function validateFulfillment(input: FulfillmentValidateInput): Promise<ApiFulfillmentValidateResponse> {
  const api = await getApi();
  return api.post<ApiFulfillmentValidateResponse>('/fulfillment/validate', input, false);
}

export async function fetchNearestStore(latitude: number, longitude: number): Promise<ApiNearestStoreResponse> {
  const api = await getApi();
  return api.get<ApiNearestStoreResponse>('/fulfillment/nearest-store', { latitude, longitude }, false);
}

// ---- Routing ----

export async function fetchRoute(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): Promise<ApiRouteResponse> {
  const api = await getApi();
  return api.get<ApiRouteResponse>('/routing/route', { from_lat: fromLat, from_lng: fromLng, to_lat: toLat, to_lng: toLng }, false);
}

export async function fetchRouteGeometry(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): Promise<ApiRouteGeometryResponse> {
  const api = await getApi();
  return api.get<ApiRouteGeometryResponse>('/routing/geometry', { from_lat: fromLat, from_lng: fromLng, to_lat: toLat, to_lng: toLng }, false);
}

// ---- Favorites ----

export async function fetchFavorites(page: number = 1): Promise<any> {
  const api = await getApi();
  return api.get('/favorites', { page }, true);
}

/**
 * Every favorite across pages. Reconciliation must see the complete server
 * set: a single page would make the rest look deleted.
 */
export async function fetchAllFavorites(): Promise<any[]> {
  const api = await getApi();
  const perPage = 100;
  const maxPages = 20;
  const byId = new Map<number, any>();
  let page = 1;

  for (;;) {
    const result = await api.get<any>('/favorites', { page, per_page: perPage }, true);
    const rows = Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : [];

    for (const item of rows) {
      const raw = item?.product ?? item;
      const id = Number(item?.product_id ?? raw?.id);
      if (Number.isFinite(id) && id > 0) byId.set(id, item);
    }

    const lastPage = Number(result?.last_page ?? 1);
    if (rows.length === 0 || !Number.isFinite(lastPage) || page >= lastPage) break;
    if (page >= maxPages) {
      console.warn(`[favorites] list exceeds ${maxPages * perPage} items; reconciling a partial set`);
      break;
    }
    page++;
  }

  return [...byId.values()];
}

export async function addFavorite(productId: number): Promise<any> {
  const api = await getApi();
  return api.post('/favorites', { product_id: productId }, true);
}

export async function removeFavorite(productId: number): Promise<void> {
  const api = await getApi();
  return api.delete(`/favorites/${productId}`, true);
}

export async function checkFavorite(productId: number): Promise<{ isFavorited: boolean }> {
  const api = await getApi();
  return api.get(`/favorites/${productId}/check`, undefined, true);
}

// ---- Recommendations ----

export async function fetchRecommendations(): Promise<any> {
  const api = await getApi();
  return api.get('/recommendations', undefined, true);
}

// ---- Banners ----

export async function fetchBanners(storeId?: number | null): Promise<ApiBanner[]> {
  const api = await getApi();
  const params = storeId != null ? { store_id: storeId } : undefined;
  const res = await api.get<{ data: ApiBanner[] }>('/banners', params, false);
  return res.data;
}

// ---- Carousel products (trending / popular / new arrivals) ----

export async function fetchTrendingProducts(): Promise<ApiProduct[]> {
  const api = await getApi();
  const res = await api.get<{ data: ApiProduct[] }>('/products/trending', undefined, false);
  return res.data;
}

export async function fetchPopularProducts(): Promise<ApiProduct[]> {
  const api = await getApi();
  const res = await api.get<{ data: ApiProduct[] }>('/products/popular', undefined, false);
  return res.data;
}

export async function fetchNewArrivals(): Promise<ApiProduct[]> {
  const api = await getApi();
  const res = await api.get<{ data: ApiProduct[] }>('/products/new-arrivals', undefined, false);
  return res.data;
}
