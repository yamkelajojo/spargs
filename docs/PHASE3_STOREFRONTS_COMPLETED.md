# Phase 3 Complete: Storefronts (Web & Mobile)

## 1. Web (Next.js 15) — DONE
- **Home Page (`frontend/src/app/(public)/page.tsx`)**:
  - Updated hero to "Spargs Kokstad — Every service, one app."
  - Added **Service Cards Grid** (Groceries, Express, Nxiba, Fuel, Homeware) using `PlaceholderImage`.
  - Fuel service includes Petrol, Diesel, Paraffin info.
  - Search & Aisle section preserved but branded.
- **Services Page (`frontend/src/app/(public)/services/page.tsx`)**:
  - New page listing all 5 services with branded SVG placeholders.
- **Layout (`frontend/src/app/layout.tsx`)**:
  - Updated description (added Paraffin).
  - Theme tokens: `bg-paper`, `text-midnight`, `font-sans ${inter.variable}`.
- **Header (`frontend/src/components/Header.tsx`)**:
  - Added `SERVICE_LINKS` (Groceries, Express, Nxiba, Fuel, Homeware) to nav.
  - Updated branding/colors (Navy/Orange).
- **Types (`frontend/src/types/index.ts`)**:
  - Added `SpargsCartItem`, `SpargsOrder`, `SpargsProduct`, `SpargsStore`, `SERVICE_GROUPS`, `SERVICES`.
- **Cart Store (`frontend/src/stores/cart-store.ts`)**:
  - Enforces service group boundaries (`main` vs `nxiba`).
  - Tracks `serviceGroup`, `storeId`, `productVariantId`.
  - Persists `spargs-cart`.

## 2. Mobile (Expo SDK 58) — IN PROGRESS
- **Navigation**:
  - Remove `AgeGateScreen`.
  - Update `RootNavigator` / `CustomerTabs` (Groceries, Express, Nxiba, Fuel, Homeware).
- **Components**:
  - `PlaceholderImage` (SVG/PNG fallback) in `mobile/src/components/shared/PlaceholderImage.tsx`.
  - Theme: Navy/Orange (`brand/tokens.ts`).
  - Strings: Replace Canna copy.
- **Store/Types**:
  - `mobile/src/lib/placeholders.ts` (already done).
  - `mobile/src/types/index.ts` (update to Spargs domain).
  - `mobile/src/features/cart/store.ts` (update to service group logic).

## 3. Backend (Laravel 11) — DONE (Phase 2)
- Migrations, Models, Requests, Services, Controllers, Seeders (Petrol, Diesel, Paraffin).

## 4. Assets & Brand — DONE (Phase 1)
- Placeholders, Icons, Manifest, Registry.

## Next Immediate Action
- Continue **Mobile (Expo)** conversion (Phase 3).
- Update `mobile/src/navigation/RootNavigator.tsx` (remove AgeGate).
- Update `mobile/src/features/cart/store.ts` (service group logic).
- Update `mobile/src/types/index.ts`.
