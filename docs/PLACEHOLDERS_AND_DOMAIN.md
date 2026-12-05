# Phase 2: Multi-Service Domain (Backend)

## 1. Migrations
- `2026_12_05_000000_add_spargs_multiservice_domain.php`
  - `stores`: `services` (JSON), `is_24_hour`, `supports_delivery`, `supports_pickup`, `fuel_station_config`, `last_service_sync`
  - `store_services`: pivot table (`store_id`, `service`, `config`)
  - `products`: `department` (`grocery|nxiba|fuel|homeware`), `express_available`, `data_source`
  - `product_variants`: `product_id`, `size`, `colour`, `sku`, `barcode`, `price_delta`
  - `store_product`: `price_override`, `product_variant_id`
  - `fuel_prices`: `store_id`, `grade`, `price_cents`, `effective_at`
  - `cart_items`: `service_group` (`main|nxiba`), `product_variant_id`, unique key
  - `orders`: `service`, `service_group`, `pickup_point` (`store_counter|express_counter|fuel_pump`), `payment_method`
  - `payment_intents`: `order_id`, `provider`, `provider_intent_id`, `client_secret`, `amount_cents`, `currency`, `status`, `idempotency_key`, `metadata`
  - `order_items`: `department`, `product_variant_id`, `sku_snapshot`

## 2. Models
- `Store`: `enabledServices()` pivot, `fuelPrices()`, scopes (`WithService`, `KokstadHub`)
- `Service`: `stores()` pivot
- `Product`: `department`, `express_available`, `data_source`, scopes (`Grocery`, `Express`, `Nxiba`, `Fuel`, `Homeware`, `Placeholder`, `Real`), variants relation
- `ProductVariant`: `product()`, `storeProducts()`
- `StoreProduct`: `price_override`, `variant()`, scope `Available`
- `FuelPrice`: `store()`
- `CartItem`: `service_group`, `variant()`, scopes (`MainGroup`, `NxibaGroup`, `Active`)
- `Order`: `service`, `service_group`, `pickup_point`, `payment_method`, `paymentIntent()`, scopes (`Grocery`, `Express`, `Nxiba`, `Fuel`, `Homeware`, `MainGroup`, `NxibaGroup`, `Active`)
- `PaymentIntent`: `order()`, `status`, `provider`, `amount_cents`
- `OrderItem`: `department`, `variant()`, `sku_snapshot`, scopes (`Grocery`, `Express`, `Nxiba`, `Fuel`, `Homeware`, `Active`)

## 3. Requests & Services
- `PlaceOrderRequest`: validation for `service`, `service_group`, `pickup_point`, `fulfilment_method`, `payment_method`, `items`
- `SimulatedStripeGateway`: `createIntent()`, `confirm()` (auto-success/failure)

## 4. Controllers
- `OrderController`: `store()` (intake + intent creation), `confirmPayment()` (gateway confirm)

## 5. Seeders
- `SpargsPlaceholderSeeder`: Kokstad hub (active, 4 services), Mthatha Kei (inactive, grocery), placeholder products (`data_source=placeholder`), fuel prices, variants
- `DatabaseSeeder`: updated to call `SpargsPlaceholderSeeder` and Spargs-branded users

## 6. Frontend / Mobile (Phase 1-2 Cleanup)
- Placeholders: `frontend/src/lib/placeholders.ts`, `mobile/src/lib/placeholders.ts`
- Components: `frontend/src/components/PlaceholderImage.tsx`, `mobile/src/components/shared/PlaceholderImage.tsx`
- Brand assets: `brand/assets/spargs-monogram.svg`, `brand/assets/spargs-primary-stacked.svg`
- Icons: generated via `scripts/generate-icons.mjs` (11 PNGs)
- Manifest: `frontend/src/app/manifest.ts`
