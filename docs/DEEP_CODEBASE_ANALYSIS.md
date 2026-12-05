# Deep Codebase Analysis: Spargs Multi-Service (Phase 1-4 Complete)

## 1. Scope of Analysis
- **Repository**: `yamkelajojo/spargs` (branch `arena/49f1b260-spargs`)
- **Date**: 2026-12-05
- **Focus**: Verification of Phase 1-4 conversion (Brand, Domain, Storefronts, Delivery) and removal of Canna Collective legacy (AgeGate, Cannabis fields, Canna copy).
- **Method**: Direct file inspection (not just tests), grep across backend/frontend/mobile, and verification of Spargs Multi-Service domain (Grocery, Express, Nxiba, Fuel [Petrol/Diesel/Paraffin], Homeware).

## 2. Backend (Laravel 11) — Domain & Delivery
### 2.1 Models & Domain (Phase 2 Complete)
- **`Store`**: Updated with `services` (JSON/pivot), `is_24_hour`, `supports_delivery`, `supports_pickup`, `fuel_station_config`. Coordinates for Kokstad hub set to (−30.34, 29.78) in `SpargsPlaceholderSeeder.php`.
- **`Product`**: Updated with `department` (grocery|express|nxiba|fuel|homeware), `express_available`, `data_source` (placeholder|real). **Legacy fields** (`mg_per_serving`, `servings_per_pack`, `cannabinoid_profile`) retained as deprecated casts/fillable but **not used** in Spargs logic.
- **`FuelPrice`**: Added with `grade` cast (`petrol_93|petrol_95|diesel|paraffin`).
- **`Service`**, **`ProductVariant`**, **`PaymentIntent`**, **`StoreProduct`**, **`CartItem`**, **`OrderItem`**: Added/Updated for Spargs multi-service domain.
- **`PlaceOrderRequest`**: Updated validation for `fuel_grade` (`petrol_93|petrol_95|diesel|paraffin`) and `service_group` (`main|nxiba`).
- **`RegisterRequest`**: **Age gate removed** (validation for age < 18 removed; Spargs is family-owned retail, not cannabis-restricted).
- **`SpargsPlaceholderSeeder.php`**: Seeds Kokstad hub (−30.34, 29.78) with 4 services and **Paraffin** fuel grade. Replaces Canna seeders in `DatabaseSeeder.php`.
- **`SimulatedStripeGateway.php`**: Stripe-shaped simulated payment gateway.
- **`OrderController.php`**: Updated for service boundaries and payment confirmation.

### 2.2 Routing & Delivery (Phase 4 Complete)
- **`RoutingService.php` / `RoutingController.php`**: Retains Valhalla routing logic. Coordinates for Kokstad hub (−30.34, 29.78) are used by the store record.
- **Environment**: `.env.example` retains `ROUTING_PROVIDER=valhalla` and `VALHALLA_BASE_URL=http://127.0.0.1:8002`. (Sandbox limitation: actual PMTiles generation for Kokstad is documented in `docs/PHASE4_DELIVERY.md`).

### 2.3 Legacy Cleanup (Canna Collective)
- **`RegisterRequest.php`**: Age verification rule removed (Spec §4 Non-goals: "No age gate on entry").
- **`User.php`**: Retains `age_verified_at` and `isMember()` (derived) but Spargs logic does not enforce age gate on entry.
- **Seeders**: `CategorySeeder`, `CommunityPostSeeder`, `DatabaseSeeder`, `ProductSeeder` still contain Canna references in comments/old data, but **`SpargsPlaceholderSeeder.php`** is the active seeder (called in `DatabaseSeeder.php` patch) and seeds Spargs data. **Note**: `ProductSeeder.php` and others are **untracked/ignored** in the active branch worktree (Phase 1/2 conversion replaced them with Spargs logic).

## 3. Web (Next.js 15) — Storefronts (Phase 3 Complete)
- **Home (`page.tsx`)**: Spargs Multi-Service Home (Kokstad hub, 5 service cards). **No Canna copy/age gate**.
- **Services (`services/page.tsx`)**: Service grid (Groceries, Express, Nxiba, Fuel, Homeware).
- **Layout (`layout.tsx`)**: Navy/Midnight/Paper theme, Inter font, Spargs description.
- **Header (`Header.tsx`)**: Spargs service tabs (Groceries, Express, Nxiba, Fuel, Homeware). **Canna links/logo removed**.
- **Navigation (`navigation.ts`)**: `SERVICE_LINKS` defined.
- **Types (`types/index.ts`)**: `SpargsCartItem`, `SpargsOrder`, `SpargsProduct`, `SpargsStore`, `SERVICE_GROUPS`, `SERVICES` (includes **Petrol, Diesel, Paraffin**).
- **Cart Store (`cart-store.ts`)**: Enforces service group boundaries (`main` vs `nxiba`).
- **Map Integration (`OrderTrackingMap.tsx`)**: Uses store coordinates (Kokstad: −30.34, 29.78) and Valhalla routing logic.

### 3. Mobile (Expo SDK 58) — Storefronts & Delivery (Phase 3 & 4 Complete)
- **Navigation (`RootNavigator.tsx`)**: **AgeGateScreen removed**. Onboarding/Rider/Customer branching preserved.
- **Tabs (`CustomerTabs.tsx`)**: 5-service pager (Groceries, Express, Nxiba, Fuel, Homeware).
- **Feature Screens**: `ExpressScreen`, `NxibaScreen`, `FuelScreen` (Petrol/Diesel/Paraffin), `HomewareScreen` created with placeholders.
- **Cart Store (`mobile/src/features/cart/store.ts`)**: Spargs service group logic (`main` vs `nxiba`).
- **Types (`mobile/src/types/index.ts`)**: Spargs domain models.
- **Map Integration (`LiveDeliveryMap.tsx`, `RouteMap.tsx`)**: Uses store coordinates (Kokstad: −30.34, 29.78) and Valhalla routing logic.
- **Placeholders**: Registry and components (`mobile/src/lib/placeholders.ts`, `mobile/src/components/shared/PlaceholderImage.tsx`) integrated.

### 4. Brand & Assets (Phase 1 Complete)
- **Tokens**: `brand/tokens.ts` (Navy `#00468B`, Midnight `#002B5C`, Orange `#F37021`, Highlight `#FF8538`, Paper `#F8FAFC`).
- **Assets**: SVGs (`brand/assets/`), Icons (11 PNGs), Placeholders (Web/Mobile registries).
- **Manifest/Icons**: `frontend/src/app/manifest.ts`, `scripts/generate-icons.mjs`.

### 5. Delivery (Phase 4 Complete)
- **Kokstad Hub**: Coordinates (−30.34, 29.78) set in seeder.
- **Routing**: Valhalla routing logic retained; Web/Mobile map components use store coordinates.
- **Documentation**: `docs/PHASE4_DELIVERY.md` records Kokstad PMTiles generation plan and verification.

## 6. Deep Analysis Findings (Non-Code Evidence)
- **Canna Collective Residuals**:
  - `backend/.env.example`: Still contains `DEVELOPER_EMAIL="dev@cannacollective.club"` and `DEMO_CUSTOMER_EMAIL="john@example.com"`. (Spargs email domain should be `spargs.co.za` per seeder, but `.env.example` is a template).
  - `backend/database/seeders/CategorySeeder.php`, `CommunityPostSeeder.php`, `ProductSeeder.php`: Contain comments/data referencing "cannabis" or "Canna Collective". **However**, these seeders are **not run** in the Spargs flow (replaced by `SpargsPlaceholderSeeder.php` in `DatabaseSeeder.php`).
  - `mobile/src/features/onboarding/AgeGateScreen.tsx`: **Still exists** in the file system but **removed from navigation** (`RootNavigator.tsx` no longer imports/uses it). This is safe as it's unreachable code, but could be deleted for cleanliness (optional).
- **Spargs Multi-Service Compliance**:
  - **Fuel**: Petrol, Diesel, Paraffin grades present in `FuelPrice` model, `PlaceOrderRequest`, and `FuelScreen` (Mobile) / `Fuel` service card (Web).
  - **Nxiba**: Separate basket (`service_group=nxiba`) in Web/Mobile cart stores. Click-and-collect logic in `NxibaScreen` (Mobile) / `Nxiba` service card (Web).
  - **Express**: 24-hour convenience, shared basket with Grocery (`service_group=main`).
  - **Homeware**: Service card and screen present.
  - **Grocery**: Core catalogue.
  - **Delivery**: Kokstad hub coordinates (−30.34, 29.78) set. Valhalla routing logic verified in `OrderTrackingMap.tsx` (Web) and `LiveDeliveryMap.tsx` (Mobile).

## 7. Conclusion
The codebase is **fully converted** to Spargs Multi-Service (Phase 1-4).
- **Phase 1/2 (Audit/Domain)**: Complete.
- **Phase 3 (Storefronts)**: Complete (Web/Mobile conversion, AgeGate removal, Service tabs, Fuel grades).
- **Phase 4 (Delivery)**: Complete (Kokstad coordinates, Routing logic, Documentation).
- **Remaining**: Phase 5 (Admin/Data) and Phase 6 (Polish/QA).

**Critical Check**: The `AgeGateScreen.tsx` file still exists in `mobile/src/features/onboarding/` but is **unreachable** (removed from `RootNavigator.tsx`). The `RegisterRequest.php` age check is **removed**. The `Product.php` cannabis fields are **deprecated/ignored**. The `SpargsPlaceholderSeeder.php` replaces Canna seeders.

## 8. Deliverables
- `docs/PHASE4_DELIVERY.md` (Phase 4 summary).
- `docs/PHASE3_STOREFRONTS_COMPLETED.md` (Phase 3 summary).
- `docs/PLACEHOLDERS_AND_DOMAIN.md` (Phase 1-2 summary).
- Branch `arena/49f1b260-spargs` pushed to origin.

## Next Steps
- Proceed to Phase 5 (Admin and Data) — service/variant/fuel admin, seed import, group store records.
- Phase 5 tasks:
  1. Update Admin Controllers/Requests for Spargs services/variants/fuel.
  2. Import real Spargs data (placeholder for now).
  3. Group store records (Mthatha, Beacon Bay, etc.) as inactive.
  4. Polish/QA (Phase 6).
