# Phase 3: Storefronts (Web & Mobile) — Spargs Multi-Service

## 1. Web (Next.js 15)
- **Navigation & Home**:
  - Remove Canna age gate & membership entry points.
  - Add service tabs/cards: Groceries (`grocery`), Express (`express`), Nxiba (`nxiba`), Fuel (`fuel`), Homeware (`homeware`).
  - Kokstad hub hero with 4 service cards.
  - Store picker (Kokstad active; others inactive).
- **Catalogue & Product Detail**:
  - Department filtering (`department` attribute).
  - Express availability badge (`express_available`).
  - Nxiba variant picker (`size`, `colour`) and "collect at" messaging (group-wide catalogue).
  - Fuel price board (`petrol_93`, `petrol_95`, `diesel`, `paraffin`) + "Order for the pump" (Express pickup).
- **Cart & Checkout**:
  - Main basket (`grocery` + `express`) vs Nxiba basket (`nxiba`).
  - Fulfilment: delivery, pickup (store/counter), pump collection (`fuel_pump`).
  - Payment: Simulated Stripe-shaped form (`card`, `cash_on_delivery`).
- **Components**:
  - `PlaceholderImage` (SVG/PNG fallback) for service cards, hero, product cards (raster fallback).
  - `SafeImage` for product catalogue.
- **Brand**:
  - Inter UI typeface.
  - Navy/Orange tokens (`brand/tokens.ts`).
  - Logos (`brand/assets/spargs-monogram.svg`, `brand/assets/spargs-primary-stacked.svg`).
  - Icons (11 PNGs generated).

## 2. Mobile (Expo SDK 58)
- **Navigation**:
  - Remove `AgeGateScreen`.
  - `RootNavigator` / `CustomerTabs`: 5 tabs (Home, Groceries, Express, Nxiba, Fuel).
  - Store picker (Kokstad hub).
- **Features**:
  - Groceries/Express: Shared basket, delivery/pickup.
  - Nxiba: Separate basket, click-and-collect, variant picker.
  - Fuel: Price board (`petrol_93`, `petrol_95`, `diesel`, `paraffin`), "Order for the pump".
  - Checkout: Simulated Stripe payment step.
- **Components**:
  - `PlaceholderImage` (SVG/PNG fallback).
  - Theme: Navy/Orange (`brand/tokens.ts`).
  - Strings: Replace Canna copy with Spargs family-owned tone.
- **Assets**:
  - `mobile/assets/icon.png`, `splash-icon.png`, `android-icon-*`, `favicon.png`.
  - `mobile/assets/placeholder.png`.

## 3. Backend Integration (Phase 2 Recap)
- API contracts match `PlaceOrderRequest` (service, group, pickup, payment, fuel_grade).
- Simulated Stripe gateway (`SimulatedStripeGateway`).
- Seeders (`SpargsPlaceholderSeeder`) with Kokstad hub, placeholder catalogue, and fuel/paraffin prices.

## 4. Deliverables in Workspace
- `frontend/src/lib/placeholders.ts` & `mobile/src/lib/placeholders.ts`
- `frontend/src/components/PlaceholderImage.tsx` & `mobile/src/components/shared/PlaceholderImage.tsx`
- `brand/assets/` SVGs & generated PNG icons.
- `docs/PLACEHOLDERS_AND_DOMAIN.md` (Phase 1-2 summary).
- `docs/PHASE3_STOREFRONTS.md` (this file).
