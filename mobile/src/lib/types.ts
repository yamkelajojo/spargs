export interface ApiCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  image?: string | null;
  sort_order: number;
}

export interface ApiProductVariant {
  id: number;
  name: string;
  slug: string;
  variant_label: string | null;
  unit: string;
  price: string | number;
  effective_price: string | number | null;
  image: string | null;
  in_stock: boolean;
}

export interface ApiProduct {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  price: string;
  sale_price: string | null;
  /** Backend-computed deal price (min of sale_price / active special pivot price / price). */
  effective_price?: string | number | null;
  unit: string;
  category_id: number;
  /** Retail vertical: grocery (default), nxiba, sella or fuel. */
  department?: string | null;
  /** Sibling grouping key: every size/colour of one style shares it. */
  variant_group?: string | null;
  /** "Grey / S" — the size/colour of this specific SKU. */
  variant_label?: string | null;
  /** True for 18+ goods (Sella alcohol); checkout must confirm age. */
  age_restricted?: boolean;
  /** Sibling SKUs of the same style, appended by the product detail endpoint. */
  variants?: ApiProductVariant[] | null;
  tags: string[] | null;
  cannabinoid_profile?: 'thc' | 'cbd' | 'mixed' | 'unknown' | null;
  mg_per_serving?: string | number | null;
  servings_per_pack?: number | null;
  ingredients?: string | null;
  allergens?: string | null;
  images: string[];
  is_featured: boolean;
  is_active: boolean;
  category?: ApiCategory;
  specials?: ApiSpecial[];
  key_points?: string[] | null;
  storage_tip?: string | null;
  brand?: string | null;
  store_count?: number;
  stores?: ApiStoreAvailability[];
}

export interface ApiStoreAvailability {
  store_product_id: number;
  id: number;
  name: string;
  slug: string;
  stock_quantity: number;
  /** Sellable units: stock minus what pending orders have reserved. */
  available_quantity?: number | null;
  is_available: boolean;
}

export interface ApiSpecial {
  id: number;
  title: string;
  sale_price?: string | null;
  /** Pivot column from product_special (the actual discount field). */
  special_price?: string | number | null;
  starts_at?: string;
  ends_at?: string;
  is_active?: boolean;
}

export interface ApiStore {
  id: number;
  name: string;
  slug: string;
  address?: string;
  phone?: string;
  latitude?: number;
  longitude?: number;
  delivery_radius_km: number;
  trading_hours?: Record<string, string> | null;
  is_active?: boolean;
  services?: string[] | null;
}

/** Public delivery pricing from GET /api/pricing. */
export interface ApiPricingConfig {
  delivery_fee: number;
  delivery_fee_cents: number;
  free_delivery_threshold: number;
  free_delivery_threshold_cents: number;
}

export interface ApiFuelBoard {
  store: ApiStore;
  grades: Array<{ grade: string; label: string; price_cents: number; effective_at: string | null }>;
  updated_at: string | null;
}

export interface ApiOrderItem {
  id: number;
  product_id: number;
  quantity: number;
  unit_price_cents: number | null;
  product_snapshot: Record<string, unknown> | null;
}

export interface ApiActivityLog {
  id: number;
  status?: string;
  event_type?: string;
  old_status?: string | null;
  new_status?: string | null;
  reason?: string | null;
  created_at: string;
  user?: { id: number; name: string } | null;
}

export interface ApiOrder {
  id: number;
  order_number?: string;
  status: string;
  payment_status: string;
  payment_method?: string | null;
  can_cancel?: boolean;
  delivery_address?: string | null;
  delivery_notes?: string | null;
  delivery_latitude?: number | null;
  delivery_longitude?: number | null;
  subtotal_cents: number | null;
  delivery_fee_cents: number | null;
  total_cents: number | null;
  customer_confirmed_at?: string | null;
  created_at: string;
  rider_rating?: number | null;
  items: ApiOrderItem[];
  store?: ApiStore | null;
  rider?: { id: number; user?: { name: string } } | null;
  activity_logs?: ApiActivityLog[];
  review?: unknown | null;
}

export interface ApiRiderLocation {
  latitude: number;
  longitude: number;
  recorded_at: string | null;
}

export interface ApiRiderTrail {
  points: ApiRiderLocation[];
  geometry: string | null;
  geometry_precision: 5 | 6;
  distance_km: number | null;
  source: 'valhalla' | 'gps';
}

export interface ApiUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: 'developer' | 'store_owner' | 'store_manager' | 'logistics_officer' | 'customer' | 'rider';
  /** Membership is created at registration for customers. */
  date_of_birth?: string | null;
  membership_number?: string | null;
  membership_joined_at?: string | null;
  age_verified_at?: string | null;
  is_member?: boolean;
  rider?: {
    id: number;
    store_id?: number | null;
    vehicle_type?: string | null;
    is_available: boolean;
    is_approved?: boolean;
    approved_at?: string | null;
    is_suspended?: boolean;
    suspended_at?: string | null;
    total_deliveries?: number;
    average_rating?: number | null;
    xp?: number;
    level?: number;
  } | null;
}

export interface ApiAuthResponse {
  user: ApiUser;
  token?: string;
}

export type ApiDispatchStatus = 'assigned' | 'retrying' | 'cancelled';

/** Outcome of the dispatch attempt that followed order placement. */
export interface ApiDispatchOutcome {
  status: ApiDispatchStatus;
  claim_latency_ms?: number | null;
  rider_id?: number | null;
  store_id?: number | null;
  rider_name?: string | null;
  store_name?: string | null;
  reason?: string | null;
}

export interface ApiPlaceOrderResponse {
  data: ApiOrder;
  dispatch: ApiDispatchOutcome;
}

export type ApiFulfilmentMethod = 'delivery' | 'pickup';

export interface ApiUserAddress {
  id: number;
  user_id: number;
  label: string;
  contact_name: string | null;
  contact_phone: string | null;
  address: string;
  latitude: string | number;
  longitude: string | number;
  is_default: boolean;
}

export interface ApiAddressInput {
  label: string;
  address: string;
  latitude: number;
  longitude: number;
  contact_name?: string;
  contact_phone?: string;
  is_default?: boolean;
}

export interface ApiCartSyncLine {
  product_id: number;
  product?: number | Record<string, unknown>;
  quantity: number;
  store_product_id: number | null;
}

export interface ApiCartSyncResponse {
  data: ApiCartSyncLine[];
  dropped: { product_id: number; reason: string }[];
}

export interface ApiPagination<T> {
  data: T[];
  total: number;
  current_page: number;
  last_page: number;
  per_page: number;
}

export interface ApiFulfillmentStore {
  id: number;
  name: string;
  slug: string;
  address?: string;
  latitude: number;
  longitude: number;
  delivery_radius_km: number;
}

export interface ApiFulfillmentUnfulfillableItem {
  product_id: number;
  product_name: string;
  requested_quantity: number;
  reason: string;
}

export interface ApiFulfillmentValidateResponse {
  success: boolean;
  store: ApiFulfillmentStore | null;
  eligible_stores: ApiFulfillmentStore[];
  unfulfillable_items: ApiFulfillmentUnfulfillableItem[];
  reason: string | null;
}

export interface ApiNearestStoreResponse {
  store: {
    id: number;
    name: string;
    slug: string;
    address: string;
    city: string;
    phone: string;
    latitude: number;
    longitude: number;
    delivery_radius_km: number;
    distance_km: number;
  } | null;
  message?: string;
}

export interface ApiRouteResponse {
  distance_km: number;
  duration_minutes: number;
  geometry: string | null;
  source: 'valhalla' | 'osrm' | 'haversine_fallback' | 'mock_fallback';
  geometry_precision?: 5 | 6;
}

export interface ApiRouteGeometryResponse {
  geometry: string | null;
  distance_km?: number;
  duration_minutes?: number;
  source?: 'valhalla' | 'osrm' | 'haversine_fallback' | 'mock_fallback';
  geometry_precision?: 5 | 6;
}

export interface ApiBannerSlide {
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  event?: string;
  url?: string;
  bgType: 'solid' | 'gradient' | 'radial';
  colors: string[];
  pattern?: string;
}

export interface ApiBanner {
  id: number;
  name: string;
  slides: ApiBannerSlide[];
  status: 'draft' | 'published';
  start_date?: string | null;
  end_date?: string | null;
  store?: { id: number; name: string; slug: string } | null;
  created_at: string;
  /**
   * New-format designed banners (`format: 'design'`, `design` filled) are not
   * rendered in the phone app yet; the phone keeps showing legacy slide
   * banners only.
   */
  format?: 'design' | 'slides';
  design?: unknown | null;
}
