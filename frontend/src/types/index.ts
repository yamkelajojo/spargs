import type { BannerDesignSpec } from '@/components/banner-engine/types'



export type UserRole = 'developer' | 'store_owner' | 'store_manager' | 'logistics_officer' | 'customer' | 'rider'

export type OrderStatus = 'pending' | 'confirmed' | 'retrying' | 'preparing' | 'ready' | 'out_for_delivery' | 'delivered' | 'cancelled'

export type FulfilmentMethod = 'delivery' | 'pickup'
export type PaymentMethod = 'cash_on_delivery' | 'card' | 'ozow' | 'payfast'



/** Public delivery pricing from GET /api/pricing (cents are the exact mirror). */

export interface PricingConfig {

  delivery_fee: number

  delivery_fee_cents: number

  free_delivery_threshold: number

  free_delivery_threshold_cents: number

}

export type PaymentStatus = 'pending' | 'paid' | 'refunded'



export interface StoreStaffAssignment { id: number; store_id: number; role: string; store?: Store | null }



export interface User {

  id: number; name: string; email: string; role: UserRole; phone: string | null; avatar: string | null; is_active: boolean

  /** Owners: the store they own (backend loads `store` on /auth/user). */

  store?: Store | null

  /**

   * Managers/logistics: their store assignment(s). Laravel serialises the

   * `storeStaff` relation as `store_staff` (relation keys are snake-cased in

   * JSON), so that is the real API field; `storeStaff` is accepted too for

   * older mock payloads and tests.

   */

  storeStaff?: StoreStaffAssignment[] | null

  store_staff?: StoreStaffAssignment[] | null

}



type UserStoreFields = Pick<User, 'store' | 'storeStaff' | 'store_staff'>



/** The store assignments on a user payload, whichever casing the API sent. */

export function userStoreAssignments(user: UserStoreFields | null | undefined): StoreStaffAssignment[] {

  return user?.storeStaff ?? user?.store_staff ?? []

}



/** The store the logged-in user operates from, if any. */

export function resolveUserStore(user: UserStoreFields | null | undefined): Store | null {

  const assignments = userStoreAssignments(user)

  return user?.store ?? assignments.find((s) => s.store)?.store ?? assignments[0]?.store ?? null

}



/** Roles in the order the UI should prefer them when it must show a single one. */

export const ROLE_PRECEDENCE: UserRole[] = ['developer', 'store_owner', 'store_manager', 'logistics_officer', 'rider', 'customer']



/**

 * Every role the account can act as: the account role plus store-staff

 * assignments. Mirrors User::effectiveRoles() on the backend, which is what

 * actually authorizes requests; this copy only drives navigation.

 */

export function userRoles(user: Pick<User, 'role' | 'storeStaff' | 'store_staff'> | null | undefined): UserRole[] {

  if (!user) return []

  const roles = new Set<UserRole>([user.role])

  for (const assignment of userStoreAssignments(user)) {

    if (ROLE_PRECEDENCE.includes(assignment.role as UserRole)) roles.add(assignment.role as UserRole)

  }

  return ROLE_PRECEDENCE.filter((role) => roles.has(role))

}



/** True when the account holds any of the roles, globally or via a store assignment. */

export function hasRole(

  user: Pick<User, 'role' | 'storeStaff' | 'store_staff'> | null | undefined,

  roles: string | readonly string[],

): boolean {

  const wanted = Array.isArray(roles) ? roles : [roles]

  return userRoles(user).some((role) => wanted.includes(role))

}

export interface Store { id: number; name: string; slug: string; address: string; city: string; phone: string; email: string | null; latitude: number; longitude: number; delivery_radius_km: number; trading_hours: Record<string, string>; logo: string | null; image: string | null; is_active: boolean; services?: string[] | null }

export interface Category { id: number; name: string; slug: string; description: string | null; image: string | null; icon: string | null; sort_order: number }

export type Department = 'grocery' | 'nxiba' | 'fuel' | 'homeware'



/** A sibling SKU in a Nxiba variant group (size/colour), returned by GET /products/{slug}. */

export interface ProductVariant { id: number; name: string; slug: string; variant_label: string | null; unit: string; price: number; effective_price: number | null; image: string | null; in_stock: boolean; stores?: Array<{ id: number; name: string; slug: string; is_available: boolean }> }



export interface Product {

  available_offers?: Array<{ id: number; name: string; store_id: number | null; discount_percent: number }>

  id: number; category_id: number; name: string; slug: string; description: string | null; image: string | null; images: string[] | null; cutout_image?: string | null; cutout_metadata?: Record<string, unknown> | null; sku?: string | null; barcode?: string | null; unit: string; price: number; sale_price: number | null; effective_price?: number | null; special_price?: number | null; tags: string[] | null; ingredients?: string | null; allergens?: string | null; is_featured: boolean; age_restricted?: boolean; category?: Category; department?: Department; variant_group?: string | null; variant_label?: string | null; variants?: ProductVariant[]; store_count?: number; stores?: Array<{ id: number; name: string; slug: string; is_available: boolean }>;

  /** Resolved discount metadata from PricingService::applyToProduct. */

  original_price?: number | null;

  final_price?: number | null;

  discount_percent?: number | null;

  saving?: number | null;

  winning_source?: 'regular' | 'sale_price' | 'special' | null;

  sale_name?: string | null;

  winning_special_id?: number | null;

  sale_ends_at?: string | null;

  /** Active specials this product belongs to (loaded on the detail endpoint). */

  specials?: Special[] | null;

}



export interface FuelGrade { grade: string; label: string; price_cents: number; price_per_litre: number; effective_at: string | null }

export interface FuelBoard { store: Store; grades: FuelGrade[]; updated_at: string | null }



/**
 * Stripe-shaped PaymentIntent record from the simulated gateway.
 * `provider` is the customer-facing brand (stripe|ozow|payfast), not the
 * configured gateway execution driver (recorded in metadata.payment_driver).
 */

export interface PaymentIntentRecord {

  id: number

  order_id: number

  provider: string

  provider_intent_id: string

  client_secret: string

  amount_cents: number

  currency: string

  status: 'requires_confirmation' | 'requires_payment_method' | 'succeeded' | 'refunded' | string

  last_error: string | null

  metadata: Record<string, unknown> | null

  order?: Order

}

export interface StoreProduct { id: number; store_id: number; product_id: number; is_available: boolean; product?: Product }

export interface CartItem { product: Product; quantity: number; store_product_id?: number }

export interface UserAddress { id: number; user_id: number; label: string; contact_name: string | null; contact_phone: string | null; address: string; latitude: number; longitude: number; is_default: boolean; created_at?: string; updated_at?: string }

export interface Order { id: number; order_number: string; status: OrderStatus; payment_status: PaymentStatus; total: number; subtotal: number; delivery_fee: number; discount?: number; fulfilment_method?: FulfilmentMethod; delivery_latitude?: number | null; delivery_longitude?: number | null; delivery_address: string | null; created_at: string; checkout_expires_at?: string | null; dispatch_escalated_at?: string | null; can_cancel?: boolean; payment_method?: string; items?: OrderItem[]; rider?: Rider; store?: Store; activity_logs?: OrderActivityLog[]; rider_id?: number | null }

export interface OrderItem { id: number; product_id: number; quantity: number; unit_price: number; total_price: number; product_snapshot: { name: string; image: string; unit: string; slug: string } }

export interface Rider { id: number; user_id: number; store_id: number | null; is_available: boolean; vehicle_type: string | null; license_plate?: string | null; max_radius_km: number; total_deliveries: number; average_rating: number; xp: number; level: number; approved_at?: string | null; suspended_at?: string | null; is_approved?: boolean; is_suspended?: boolean; user?: User; store?: { id: number; name: string; slug: string } | null }

export interface RiderLocationPing { latitude: number | string; longitude: number | string; accuracy?: number | string | null; recorded_at: string; order_id?: number | null }

export interface RiderReview { id: number; order_id: number; rating: number; comment: string | null; created_at: string; reviewer?: { id: number; name: string } | null }

export interface RiderDetail extends Rider { license_plate?: string | null; reviews?: RiderReview[]; active_deliveries: Order[]; history: Paginated<Order>; last_location: RiderLocationPing | null }

export interface OrderActivityLog { id: number; order_id: number; user_id: number | null; event_type: string; old_status: string | null; new_status: string | null; metadata: Record<string, unknown>; created_at: string }

export interface Special {

  id: number

  title: string

  slug: string

  description: string | null

  banner_image: string | null

  start_date: string

  end_date: string

  is_active?: boolean

  /** null/undefined = chain-wide (developer-created); otherwise owning store. */

  store_id?: number | null

  store?: Store | null

  banner?: { id: number; name: string; status: 'draft' | 'published' } | null

  /** Public /specials/{slug} only: is_active and inside the date window right now. */

  in_window?: boolean

  /** Admin list/detail only: how many attached products this sale actually wins. */

  wins_count?: number

  overridden_count?: number

  products_count?: number

  products?: Product[]

  /** Products retained in the offer while unavailable in its store. */
  unavailable_products?: Array<{ id: number; name: string }>

}



/** Admin-editable discount cap (GET/PUT /admin/discount-settings). */

export interface DiscountSettings {

  max_discount_percent: number

}

export interface CommunityPost { id: number; title: string; slug: string; content: string | null; image: string | null; category: 'gallery' | 'csr'; event_date: string | null; is_published?: boolean }

export interface CareerListing { id: number; title: string; slug: string; description: string; requirements: string | null; location: string; type: string; department: string | null; closes_at: string | null; is_active?: boolean }

export interface Paginated<T> { current_page: number; data: T[]; per_page: number; total: number; last_page: number }

export type DispatchStatus = 'assigned' | 'retrying' | 'cancelled' | 'pickup' | 'payment_required' | 'confirmed'

export interface Dispatch {

  status: DispatchStatus

  claim_latency_ms?: number | null

  rider_id: number | null

  store_id: number | null

  rider_name?: string | null

  store_name?: string | null

}

export interface OrderPlacementResult { data: Order; dispatch: Dispatch }



export interface FeedEvent {

  id: string

  type: string

  severity: string

  message: string

  entity_type: string

  entity_id: number

  created_at: string

}



export interface EventFeedResponse {

  events: FeedEvent[]

  next_cursor: string | null

}



export interface BannerSlide {

  title: string

  subtitle?: string

  ctaLabel?: string

  url?: string

  bgType: 'solid' | 'gradient' | 'radial'

  colors: string[]

  pattern?: string

}



export interface Banner {

  id: number

  name: string

  slides: BannerSlide[]

  status: 'draft' | 'published'

  start_date?: string | null

  end_date?: string | null

  store?: Store

  created_at: string

  /** Set when this banner fronts a sale; the slide CTA points at the sale page. */

  special_id?: number | null

  special?: { id: number; slug: string; title: string; store_id?: number | null } | null

  /** New-format designed banner. Null/undefined on legacy slide banners. */

  design?: BannerDesignSpec | null

  format?: 'design' | 'slides'

  /** Anonymous counters (new-format and legacy banners). */

  views?: number

  clicks?: number

}



// ---- Analytics overview (GET /api/operations/analytics) ----

/** Consolidated per-store, per-period analytics payload (see the 2026-12-21 design brief). */

/** Filters the analytics overview is read under. */

export interface AnalyticsFilters {

  /** Preset window; ignored when both dates are set. */

  period?: string

  /** Inclusive start date (YYYY-MM-DD) of a custom window. */

  start?: string

  /** Inclusive end date (YYYY-MM-DD) of a custom window. */

  end?: string

  /** What the deltas are measured against. */

  compare?: 'previous' | 'year' | 'none'

  /** One product category at a time; null/undefined means everything. */

  category_id?: number | null

}



/** The window a payload was built for, echoed back so the UI can label it. */

export interface AnalyticsMeta {

  period: string

  start: string

  end: string

  days: number

  granularity: 'day' | 'week'

  compare: 'previous' | 'year' | 'none'

  category_id: number | null

  timezone: string

}



export interface AnalyticsOverview {

  /** Window and grouping the payload was built for. Absent on older payloads. */

  meta?: AnalyticsMeta

  kpis: {

    revenue: number

    revenue_previous: number

    /** null when there is nothing to compare with (or comparison is off). */

    revenue_delta_pct: number | null

    orders: number

    units: number

  }

  order_mix: {

    fulfilment: { delivery: number; pickup: number }

    payment: { card: number; ozow: number; payfast: number; cash: number }

    customer: { new: number; returning: number }

  }

  cancellations: {

    count: number

    rate_pct: number

    lost_revenue: number

    reasons: Array<{ reason: string; count: number; lost_revenue: number }>

  }

  delivery: {

    delivered_count: number

    avg_minutes: number | null

    p50_minutes: number | null

    p90_minutes: number | null

    /** null when no delivered order carried a promise (eta_seconds). */

    on_time_pct: number | null

    late_orders: number

  }

  fleet: Array<{ rider_id: number; name: string; available: boolean; deliveries: number; distance_km: number }>

  search: Array<{ query: string; count: number }>

  /** Terms that returned no products (catalogue gaps). */

  search_zero: Array<{ query: string; count: number }>

  top_products: Array<{ id: number; name: string; revenue: number; units: number; orders: number; share: number }>

  categories: Array<{ id: number; name: string; revenue: number; share: number; delta_pct: number | null }>

  timeseries: Array<{ date: string; revenue: number; units: number; orders: number; revenue_previous: number }>

}



// ---- Admin search palette ----



export interface AdminSearchGroup<T> { total: number; items: T[] }

export interface AdminSearchOrder { id: number; order_number: string; status: string; total: number; customer_name: string | null; created_at: string }

export interface AdminSearchProductOrder { id: number; order_number: string; status: string; created_at: string }

export interface AdminSearchProduct { id: number; name: string; slug: string; image: string | null; price: number; category: string | null; unit: string | null; variants_count: number; is_available: boolean | null; orders: AdminSearchProductOrder[] }

export interface AdminSearchRider { id: number; name: string | null; email: string | null; store: string | null; is_suspended: boolean; is_approved: boolean }

export interface AdminSearchPerson { id: number; name: string; email: string; role: string }

export interface AdminSearchSpecial { id: number; title: string; slug: string; is_active: boolean }

export interface AdminSearchStore { id: number; name: string; slug: string }

export interface AdminSearchResults {

  query: string

  orders: AdminSearchGroup<AdminSearchOrder>

  products: AdminSearchGroup<AdminSearchProduct>

  riders: AdminSearchGroup<AdminSearchRider>

  people: AdminSearchGroup<AdminSearchPerson>

  specials: AdminSearchGroup<AdminSearchSpecial>

  stores: AdminSearchGroup<AdminSearchStore>

}

