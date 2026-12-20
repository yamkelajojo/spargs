export type UserRole = 'developer' | 'store_owner' | 'store_manager' | 'logistics_officer' | 'customer' | 'rider'
export type OrderStatus = 'pending' | 'confirmed' | 'retrying' | 'preparing' | 'ready' | 'out_for_delivery' | 'delivered' | 'cancelled'
export type FulfilmentMethod = 'delivery' | 'pickup'

/** Public delivery pricing from GET /api/pricing (cents are the exact mirror). */
export interface PricingConfig {
  delivery_fee: number
  delivery_fee_cents: number
  free_delivery_threshold: number
  free_delivery_threshold_cents: number
}
export type PaymentStatus = 'pending' | 'paid' | 'refunded'

export interface User {
  id: number; name: string; email: string; role: UserRole; phone: string | null; avatar: string | null; is_active: boolean
  /** Owners: the store they own (backend loads `store` on /auth/me). */
  store?: Store | null
  /** Managers/logistics: their store assignment(s) (backend loads `storeStaff.store`). */
  storeStaff?: Array<{ id: number; store_id: number; role: string; store?: Store | null }> | null
}

/** The store the logged-in user operates from, if any. */
export function resolveUserStore(user: Pick<User, 'store' | 'storeStaff'> | null | undefined): Store | null {
  return user?.store ?? user?.storeStaff?.find((s) => s.store)?.store ?? user?.storeStaff?.[0]?.store ?? null
}

/** Roles in the order the UI should prefer them when it must show a single one. */
export const ROLE_PRECEDENCE: UserRole[] = ['developer', 'store_owner', 'store_manager', 'logistics_officer', 'rider', 'customer']

/**
 * Every role the account can act as: the account role plus store-staff
 * assignments. Mirrors User::effectiveRoles() on the backend, which is what
 * actually authorizes requests; this copy only drives navigation.
 */
export function userRoles(user: Pick<User, 'role' | 'storeStaff'> | null | undefined): UserRole[] {
  if (!user) return []
  const roles = new Set<UserRole>([user.role])
  for (const assignment of user.storeStaff ?? []) {
    if (ROLE_PRECEDENCE.includes(assignment.role as UserRole)) roles.add(assignment.role as UserRole)
  }
  return ROLE_PRECEDENCE.filter((role) => roles.has(role))
}

/** True when the account holds any of the roles, globally or via a store assignment. */
export function hasRole(
  user: Pick<User, 'role' | 'storeStaff'> | null | undefined,
  roles: string | readonly string[],
): boolean {
  const wanted = Array.isArray(roles) ? roles : [roles]
  return userRoles(user).some((role) => wanted.includes(role))
}
export interface Store { id: number; name: string; slug: string; address: string; city: string; phone: string; email: string | null; latitude: number; longitude: number; delivery_radius_km: number; trading_hours: Record<string, string>; logo: string | null; image: string | null; is_active: boolean; services?: string[] | null }
export interface Category { id: number; name: string; slug: string; description: string | null; image: string | null; icon: string | null; sort_order: number }
export type Department = 'grocery' | 'nxiba' | 'fuel' | 'homeware'

/** A sibling SKU in a Nxiba variant group (size/colour), returned by GET /products/{slug}. */
export interface ProductVariant { id: number; name: string; slug: string; variant_label: string | null; unit: string; price: number; effective_price: number | null; image: string | null; in_stock: boolean }

export interface Product { id: number; category_id: number; name: string; slug: string; description: string | null; image: string | null; images: string[] | null; unit: string; price: number; sale_price: number | null; effective_price?: number | null; special_price?: number | null; tags: string[] | null; cannabinoid_profile?: 'thc' | 'cbd' | 'mixed' | 'unknown' | null; mg_per_serving?: number | null; servings_per_pack?: number | null; ingredients?: string | null; allergens?: string | null; is_featured: boolean; age_restricted?: boolean; category?: Category; department?: Department; variant_group?: string | null; variant_label?: string | null; variants?: ProductVariant[]; store_count?: number; stores?: Array<{ id: number; name: string; slug: string; stock_quantity: number; available_quantity: number; is_available: boolean }> }

export interface FuelGrade { grade: string; label: string; price_cents: number; price_per_litre: number; effective_at: string | null }
export interface FuelBoard { store: Store; grades: FuelGrade[]; updated_at: string | null }

/** Stripe-shaped PaymentIntent record from the simulated gateway. */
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
export interface StoreProduct { id: number; store_id: number; product_id: number; stock_quantity: number; is_available: boolean; product?: Product }
export interface CartItem { product: Product; quantity: number; store_product_id?: number }
export interface UserAddress { id: number; user_id: number; label: string; contact_name: string | null; contact_phone: string | null; address: string; latitude: number; longitude: number; is_default: boolean; created_at?: string; updated_at?: string }
export interface Order { id: number; order_number: string; status: OrderStatus; payment_status: PaymentStatus; total: number; subtotal: number; delivery_fee: number; discount?: number; fulfilment_method?: FulfilmentMethod; delivery_latitude?: number | null; delivery_longitude?: number | null; delivery_address: string | null; created_at: string; can_cancel?: boolean; payment_method?: string; items?: OrderItem[]; rider?: Rider; store?: Store; activity_logs?: OrderActivityLog[]; rider_id?: number | null }
export interface OrderItem { id: number; product_id: number; quantity: number; unit_price: number; total_price: number; product_snapshot: { name: string; image: string; unit: string; slug: string } }
export interface Rider { id: number; user_id: number; store_id: number | null; is_available: boolean; vehicle_type: string | null; max_radius_km: number; total_deliveries: number; average_rating: number; xp: number; level: number; approved_at?: string | null; suspended_at?: string | null; is_approved?: boolean; is_suspended?: boolean; user?: User; store?: { id: number; name: string; slug: string } | null }
export interface RiderLocationPing { latitude: number | string; longitude: number | string; accuracy?: number | string | null; recorded_at: string; order_id?: number | null }
export interface RiderDetail extends Rider { license_plate?: string | null; active_deliveries: Order[]; history: Paginated<Order>; last_location: RiderLocationPing | null }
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
  products?: Product[]
}
export interface CommunityPost { id: number; title: string; slug: string; content: string | null; image: string | null; category: 'gallery' | 'csr'; event_date: string | null; is_published?: boolean }
export interface CareerListing { id: number; title: string; slug: string; description: string; requirements: string | null; location: string; type: string; department: string | null; closes_at: string | null; is_active?: boolean }
export interface Paginated<T> { current_page: number; data: T[]; per_page: number; total: number; last_page: number }
export type DispatchStatus = 'assigned' | 'retrying' | 'cancelled' | 'pickup'
export interface Dispatch {
  status: DispatchStatus
  claim_latency_ms: number | null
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
  special?: { id: number; slug: string; title: string } | null
}
