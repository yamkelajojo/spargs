export type UserRole = 'developer' | 'store_owner' | 'store_manager' | 'logistics_officer' | 'customer' | 'rider'
export type OrderStatus = 'pending' | 'confirmed' | 'retrying' | 'preparing' | 'ready' | 'out_for_delivery' | 'delivered' | 'cancelled'
export type FulfilmentMethod = 'delivery' | 'pickup'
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

export interface Store {
  id: number; name: string; slug: string; address: string; city: string; phone: string; email: string | null; latitude: number; longitude: number; delivery_radius_km: number; trading_hours: Record<string, string>; logo: string | null; image: string | null; is_active: boolean
  // Spargs multi-service fields
  services?: string[] // grocery, express, nxiba, fuel, homeware
  is24Hour?: boolean
  supportsDelivery?: boolean
  supportsPickup?: boolean
  fuelStationConfig?: { pumpCount?: number; forecourtOpen?: boolean } | null
}

export interface Category { id: number; name: string; slug: string; description: string | null; image: string | null; icon: string | null; sort_order: number }
export interface Product {
  id: number; category_id: number; name: string; slug: string; description: string | null; image: string | null; images: string[] | null; unit: string; price: number; sale_price: number | null; effective_price?: number | null; special_price?: number | null; tags: string[] | null;
  // Spargs domain fields
  department?: 'grocery' | 'express' | 'nxiba' | 'fuel' | 'homeware'
  expressAvailable?: boolean
  dataSource?: 'placeholder' | 'real'
  // Legacy Canna fields (deprecated)
  cannabinoid_profile?: 'thc' | 'cbd' | 'mixed' | 'unknown' | null; mg_per_serving?: number | null; servings_per_pack?: number | null; ingredients?: string | null; allergens?: string | null; is_featured: boolean; category?: Category
}

export interface StoreProduct {
  id: number; store_id: number; product_id: number; stock_quantity: number; reserved_quantity?: number; is_available: boolean; price_override?: number | null; product_variant_id?: number | null; product?: Product; variant?: ProductVariant
}

export interface ProductVariant {
  id: number; product_id: number; size?: string | null; colour?: string | null; sku: string; barcode?: string | null; price_delta: number; product?: Product
}

export interface CartItem {
  product: Product; quantity: number; store_product_id?: number; product_variant_id?: number | null
  // Spargs domain
  serviceGroup?: 'main' | 'nxiba'
}

export interface UserAddress { id: number; user_id: number; label: string; contact_name: string | null; contact_phone: string | null; address: string; latitude: number; longitude: number; is_default: boolean; created_at?: string; updated_at?: string }

export interface Order {
  id: number; order_number: string; status: OrderStatus; payment_status: PaymentStatus; total: number; subtotal: number; delivery_fee: number; fulfilment_method?: FulfilmentMethod; delivery_latitude?: number | null; delivery_longitude?: number | null; delivery_address: string | null; created_at: string; can_cancel?: boolean; payment_method?: string; items?: OrderItem[]; rider?: Rider; store?: Store; activity_logs?: OrderActivityLog[]; rider_id?: number | null
  // Spargs domain fields
  service?: 'grocery' | 'express' | 'nxiba' | 'fuel' | 'homeware'
  serviceGroup?: 'main' | 'nxiba'
  pickupPoint?: 'store_counter' | 'express_counter' | 'fuel_pump'
  fuelGrade?: 'petrol_93' | 'petrol_95' | 'diesel' | 'paraffin'
}

export interface OrderItem {
  id: number; product_id: number; quantity: number; unit_price: number; total_price: number; product_snapshot: { name: string; image: string; unit: string; slug: string }
  // Spargs domain
  department?: 'grocery' | 'express' | 'nxiba' | 'fuel' | 'homeware'
  productVariantId?: number | null
  skuSnapshot?: string | null
}

export interface Rider { id: number; user_id: number; store_id: number | null; is_available: boolean; vehicle_type: string | null; max_radius_km: number; total_deliveries: number; average_rating: number; xp: number; level: number; user?: User }
export interface OrderActivityLog { id: number; order_id: number; user_id: number | null; event_type: string; old_status: string | null; new_status: string | null; metadata: Record<string, unknown>; created_at: string }
export interface Special {
  id: number; title: string; slug: string; description: string | null; banner_image: string | null; start_date: string; end_date: string; is_active?: boolean;
  /** null/undefined = chain-wide (developer-created); otherwise owning store. */
  store_id?: number | null; store?: Store | null; banner?: { id: number; name: string; status: 'draft' | 'published' } | null;
  /** Public /specials/{slug} only: is_active and inside the date window right now. */
  in_window?: boolean; products?: Product[]
}
export interface Recipe { id: number; title: string; slug: string; description: string | null; ingredients: string | string[]; method: string; image: string | null; category: string | null; prep_time: number | null; cook_time: number | null; servings: number | null; is_featured?: boolean }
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
  id: string; type: string; severity: string; message: string; entity_type: string; entity_id: number; created_at: string
}

export interface EventFeedResponse {
  events: FeedEvent[]
  next_cursor: string | null
}

export interface BannerSlide {
  title: string; subtitle?: string; ctaLabel?: string; url?: string; bgType: 'solid' | 'gradient' | 'radial'; colors: string[]; pattern?: string
}

export interface Banner {
  id: number; name: string; slides: BannerSlide[]; status: 'draft' | 'published'; start_date?: string | null; end_date?: string | null; store?: Store; created_at: string
  /** Set when this banner fronts a sale; the slide CTA points at the sale page. */
  special_id?: number | null; special?: { id: number; slug: string; title: string } | null
}

// Spargs service definitions
export const SERVICE_GROUPS = {
  main: { key: 'main', label: 'Main Basket (Grocery + Express)', allowsDelivery: true, allowsPickup: true },
  nxiba: { key: 'nxiba', label: 'Nxiba Basket', allowsDelivery: false, allowsPickup: true },
} as const

export type ServiceGroupKey = keyof typeof SERVICE_GROUPS

export interface SpargsCartItem extends CartItem {
  serviceGroup: ServiceGroupKey
  productVariantId?: number | null
  department?: 'grocery' | 'express' | 'nxiba' | 'fuel' | 'homeware'
}

export interface SpargsOrder extends Order {
  service: 'grocery' | 'express' | 'nxiba' | 'fuel' | 'homeware'
  serviceGroup: ServiceGroupKey
  pickupPoint?: 'store_counter' | 'express_counter' | 'fuel_pump'
  paymentMethod: 'card' | 'cash_on_delivery'
  fuelGrade?: 'petrol_93' | 'petrol_95' | 'diesel' | 'paraffin'
}

export interface SpargsProduct extends Product {
  department?: 'grocery' | 'express' | 'nxiba' | 'fuel' | 'homeware'
  expressAvailable?: boolean
  dataSource?: 'placeholder' | 'real'
}

export interface SpargsStore extends Store {
  services?: string[] // grocery, express, nxiba, fuel, homeware
  is24Hour?: boolean
  supportsDelivery?: boolean
  supportsPickup?: boolean
  fuelStationConfig?: { pumpCount?: number; forecourtOpen?: boolean } | null
}

// Service definitions
export const SERVICES = [
  { key: 'grocery', title: 'Groceries', department: 'grocery', group: 'main', allowsDelivery: true, allowsPickup: true },
  { key: 'express', title: '24-hour Express', department: 'express', group: 'main', allowsDelivery: true, allowsPickup: true },
  { key: 'nxiba', title: 'Nxiba Clothing', department: 'nxiba', group: 'nxiba', allowsDelivery: false, allowsPickup: true },
  { key: 'fuel', title: 'Spargs Fuel', department: 'fuel', group: 'main', allowsDelivery: false, allowsPickup: true },
  { key: 'homeware', title: 'Homeware', department: 'homeware', group: 'main', allowsDelivery: true, allowsPickup: true },
] as const
