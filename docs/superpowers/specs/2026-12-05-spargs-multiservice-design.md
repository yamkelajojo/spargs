# Spargs — Multi-Service Retail Platform

**Status:** Draft for approval — product, payment and typography direction confirmed 2026-12-05
**Date:** 2026-12-05
**Owner:** Spargs (family-owned independent SPAR retailer)
**Source codebase:** `C:\Users\Acer\Documents\Software\2026\cannacollective`
**Target repository:** `C:\Users\Acer\Documents\Software\2026\spargs`
**Brand source:** `C:\Users\Acer\Documents\Software\Just\spargs-logo-library` and `C:\Users\Acer\Documents\Software\Just\spargs-logo-library-two`

---

## 1. Intent and why

Spargs is a family-owned retail group operating as an independent SPAR retailer across the Eastern Cape and KwaZulu-Natal. The group's primary site is a multi-functional hub in Kokstad: Spargs Supermarket, a 24-hour SPAR Express, Spargs Fuel, and the Nxiba clothing department. Larger stores (Mthatha, Beacon Bay) run as one-stop shops; the wider group covers Mthatha (Kei, Sutherland, Madeira, Ikwezi), Beacon Bay, Butterworth, Engcobo, Idutywa and Mt Frere.

Spargs has little dedicated digital presence today. The national SPAR Group runs SPAR2U, but Spargs' own stores are not represented by it. The opportunity is to build **the primary digital touchpoint for a trusted local brand** — grocery commerce, a true 24-hour convenience channel, clothing, fuel information, and the delivery/rider experience — rather than compete with an existing internal app.

The platform must launch focused on **Kokstad** while being architected from day one for **multiple stores, location-specific inventory and pricing, and store-specific service sets**.

## 2. Evidence base

| Source | What we take from it |
|---|---|
| `cannacollective` | Laravel 12 API + Next.js web + Expo mobile monorepo; product/store/order/rider/admin/operations features; Valhalla routing; offline Durban PMTiles; delivery/pickup fulfilment; live tracking; rider and dispatch apps; test suites |
| `checkstar` | A supermarket-domain sibling of the same codebase (15 categories, 270 products with images) — used as **seed data**, not as the code base |
| `spargs-logo-library` | Master S geometry + six horizon bars; navy/orange tokens; 9 lockups; 8 themes; 8 logo states; CSS keyframes; adaptive WebGL fallback; static asset export |
| `spargs-logo-library-two` | Brand state machine with S morphs (Nxiba hanger, Fuel drop, Express minim, success check); spring transitions; branded loaders, skeletons and progress; async empty/error/success states; tone map per department; View Transitions; fly-to-cart choreography |
| Owner brief | Store footprint, Kokstad hub services, Nxiba concept, SPAR2U context, social-first promotions, first-mover advantage, delivery/rider requirement |

## 3. Goals

- **G1 — One Spargs app across four services.** Supermarket, SPAR Express, Nxiba and Fuel share navigation, account, brand and delivery platform, while behaving correctly for each service.
- **G2 — Kokstad live, group-ready.** Kokstad hub is the launch store. Every store is a first-class record with its own services, hours, radius, inventory and prices.
- **G3 — Keep the delivery system.** Rider app, dispatch, live tracking, ETA, delivery radius, pickup, and map/routing all carry over from the Canna Collective implementation.
- **G4 — Service-aware commerce.** Grocery and Express share one basket because they share stock and staff. Nxiba has its own basket and click-and-collect. Fuel is information plus Express convenience items collected at the pump.
- **G5 — Brand system on web and native.** The Spargs logo, its states, transitions and loaders are the shared visual language, not decoration bolted on.
- **G6 — Real retail operations.** Admin can manage stores, services, products, variants, stock, prices, fuel prices, orders, riders, staff, specials and banners per store.

## 4. Non-goals

- No cannabis-specific behaviour: no age gate on entry, no membership gating, no "members-only" product visibility, no cannabinoid fields in the customer experience.
- No real fuel-pump prepayment or forecourt integration in v1. Fuel shows prices and station information; convenience items are ordered through Express and collected at the pump.
- No marketplace or third-party sellers.
- No loyalty programme, wallet or stored-card vault in v1. Payment is simulated behind a Stripe-ready contract; no live charges and no real card data are handled in v1.
- No new tile/graph generation for every group town in v1. Kokstad is the coverage target; other stores use the existing online routing path.
- No 3D logo, GLB export, or shader ribbon in the product. Those stay in the brand studio.

## 5. Anti-goals

- A rebrand that still reads as Canna Collective: residual cannabis copy, leaf motifs, age gate, or "members" language anywhere customer-facing.
- Four disconnected mini-apps with duplicated navigation and four separate identities.
- A "multi-store" claim that is only a store dropdown — inventory, pricing, services and fulfilment must actually vary by store.
- Delivering fuel, clothing from the wrong store, or an Express order from a closed supermarket.
- Shipping the checkstar product photography to a real trading site. Those images are a Checkers Sixty60 cache and are **development placeholders only**.

## 6. Constraints

- **Stack is fixed by the source repo:** Laravel API (`backend`), Next.js App Router (`frontend`), Expo SDK 58 (`mobile`), SQLite by default, Sanctum auth, root Node scripts.
- **Geography:** Kokstad, KZN (approx. −30.34, 29.78). The current offline tile pack is Durban; a Kokstad pack and routing graph must be produced. Group stores outside the pack use the online path.
- **Brand palette:** Spargs navy `#00468B`, midnight `#002B5C`, sunrise orange `#F37021`, highlight `#FF8538`, with the paper/powder/mist neutrals from `brandTokens`. This replaces the Canna charcoal/yellow system entirely.
- **Typography:** **Inter** is the UI stack on web and native. The logo wordmark stays the logo asset as drawn in the brand library until a final mark is supplied; it is not set in Inter.
- **Trademark:** "Spargs" and any SPAR association are assumed to be used with the owner's authority.
- **Payments:** Stripe is the target provider, but v1 runs a **mocked/simulated gateway** behind a Stripe-shaped contract. No live keys, charges or real card data in v1.
- **Product data:** real Spargs catalogue, Nxiba range, fuel prices and store coordinates are not yet supplied. Placeholder data must be clearly separable from real data.

## 7. Approaches considered

### A. Start from a copy of `cannacollective`, rebrand, add the service modules — **chosen**

Keep the newest code and the delivery system the owner explicitly wants. Import the checkstar catalogue as data. Port the Spargs brand kit. Add the service/variant/fuel model.

- **Pros:** newest routing, offline maps, dispatch, tracking, tests and brand centralisation; the fork-and-rebrand path is already proven by the checkstar → cannacollective history; the delivery stack is preserved rather than re-ported.
- **Cons:** must strip cannabis surfaces; its seeded catalogue is tiny, so the checkstar dataset is needed; some business logic (membership, age gate) must be removed rather than renamed.

### B. Start from `checkstar`, port Canna's newer map/rider work — rejected

Closest domain and a ready supermarket catalogue, but older code and an OSRM map stack. The owner's highest-priority system (delivery/maps/rider) would be the thing re-ported, which is the most work and the highest risk.

### C. Clean repository, cherry-pick from all three — rejected

Cleanest brand story, but discards tested code and rebuilds the parts that already work. Slowest and least predictable.

**Decision:** A.

## 8. Product model

### 8.1 Stores and services

A `Store` is a physical location. Each store enables one or more **services**:

| Service | Key | What it is | Fulfilment |
|---|---|---|---|
| Supermarket | `grocery` | Core grocery catalogue | Delivery and pickup |
| SPAR Express | `express` | 24-hour convenience channel over the same store stock plus hot food/essentials | Pickup at the Express counter; fuel-pump collection at Kokstad; delivery where the store offers it |
| Nxiba | `nxiba` | In-store clothing department | Click-and-collect from the stocking store |
| Fuel | `fuel` | Forecourt information and convenience pre-order | No delivery; Express items collected at the pump |
| Homeware | `homeware` | Larger-format stores only; optional | Pickup (v1) |

Kokstad hub enables `grocery`, `express`, `nxiba`, `fuel`. Other stores default to `grocery`; Mthatha and Beacon Bay may enable `nxiba`, `fuel`, `homeware` when the owner confirms. The set is data, not code.

### 8.2 Module taxonomy

- **Department** (`grocery`, `nxiba`, `fuel`, `homeware`) is a product attribute.
- **Express is a service, not a department.** Express exposes a curated subset of grocery plus a hot-food/essentials range, filtered by `express_available` and the store's 24-hour flag.
- Categories remain the browsing taxonomy. Nxiba gets its own category tree (gender, type) plus size/colour filters.
- Fuel is not a product catalogue. It is a store service with fuel grades and prices, plus the Express convenience range.

### 8.3 Cart and checkout boundaries (owner decision: option 1)

- **Main basket = grocery + Express.** One cart, one checkout, one store. The customer chooses delivery or pickup at checkout; Express pickup can be flagged "collect at the Express counter/pump". Because the stock is the same, a customer can mix milk, a pie and a late-night snack.
- **Nxiba basket = separate.** Its own cart and checkout. Fulfilment is click-and-collect only. The **Nxiba catalogue is group-wide**, not limited to the selected store: every item shows the store that stocks it ("Collect at: Mthatha Kei"), and checkout binds the order to that stocking store. If the selected store stocks the item, it is the default collection point. No inter-store transfers and no Nxiba delivery in v1.
- **Fuel = no cart.** Fuel shows live/sample prices, station details and directions, plus an "Order for the pump" entry that adds Express items to the main basket with pickup-at-pump fulfilment.

This boundary is enforced in the API, not only the UI: carts and orders carry a `service_group` of `main` or `nxiba`. Express fulfilment modes are pickup-at-counter, pickup-at-pump (where the store has a forecourt), and delivery only when the store supports it and is inside trading hours. Fuel-pump collection is an **Express pickup order with `pickup_point = fuel_pump`**, not a separate fuel order type. Express delivery reuses the same dispatch and rider system as grocery.

### 8.4 Multi-store behaviour

- Store picker on first use, persisted per account/device.
- All catalogue, stock, price and fulfilment queries are scoped by store.
- Per-store price override is supported; a missing override falls back to the product price.
- Delivery radius, delivery fee, trading hours and 24-hour flag live on the store.
- A product that exists in the group catalogue but is not stocked at the selected store is hidden or shown as unavailable, never silently sold.
- Nxiba can be centralised: the Nxiba catalogue is group-wide and each item names its stocking store and collection point. Kokstad customers can buy an item stocked only at Mthatha or Beacon Bay and collect it there; inter-store transfers are not part of v1.
- **Only owner-confirmed stores are publicly active.** Kokstad is active at launch with all four services. The other group stores are seeded **inactive** with a provisional `grocery` service set until the owner confirms the matrix; the architecture is real, the unconfirmed data is simply not exposed.

## 9. Technical design

### 9.1 Repository shape and scaffolding

Create `2026/spargs` as a **clean copy of the cannacollective working tree** with a fresh git history.

- Copy `backend`, `frontend`, `mobile`, `scripts`, `docs`, root config and docs.
- Exclude `.git`, `node_modules`, `backend/vendor`, `frontend/.next`, `mobile/dist`, Android build output, logs, caches and local env files.
- **Share map data instead of duplicating it.** `spargs/assets/maps` and `spargs/valhalla-src` are Windows directory junctions to the existing `cannacollective` copies (later movable to a shared `2026/map-data` folder). All code paths stay repo-relative (`assets/maps/tiles/durban/...`), so nothing in the app changes; both are gitignored, and `scripts/setup.mjs` creates the junctions on a fresh machine or prints the exact command.
- Re-initialise git and make the first commit the scaffold.
- Rename: root package `spargs`, frontend package `spargs-frontend`, backend `APP_NAME=Spargs`, mobile app name `Spargs`, slug `spargs-mobile`, scheme `spargs`, bundle/package `za.co.spargs.mobile`.
- Remove Canna research/design artefacts that do not describe Spargs; keep the reusable engineering docs (routing, Ferrostar, API reference) after review.

### 9.2 Domain model changes

New or changed tables (names indicative; exact migrations belong to the implementation plan):

- `stores`: add `services` (JSON or pivot), `is_24_hour`, `supports_delivery`, `supports_pickup`, optional `fuel_station` config.
- `store_services` (preferred over JSON if admin editing matters): `store_id`, `service`, `config` JSON.
- `products`: add `department` (`grocery|nxiba|fuel|homeware`), `express_available`, remove/stop using cannabis-only fields (`mg_per_serving`, `servings_per_pack`, cannabinoid profile).
- `product_variants`: `product_id`, `size`, `colour`, `sku`, `barcode`, `price_delta`; Nxiba requires this.
- `store_variant` or `store_product.variant_id`: per-store stock/reserved for variants.
- `store_product`: add optional `price` override; keep stock/reserved/availability.
- `fuel_prices`: `store_id`, `grade` (93/95/diesel), `price_cents`, `effective_at`.
- `cart_items`: add `service_group` (`main|nxiba`) and nullable `product_variant_id`; uniqueness keyed by user + group + product + variant.
- `orders`: add `service` (`grocery|express|nxiba|fuel|homeware`), `service_group`, and `pickup_point` (`store_counter|express_counter|fuel_pump`, nullable for delivery); keep `fulfilment_method` and pickup notes. `payment_method` accepts `card|cash_on_delivery`.
- `payment_intents`: `order_id`, `provider` (`simulated|stripe`), `provider_intent_id`, `client_secret`, `amount_cents`, `currency`, `status`, `idempotency_key` (unique), `metadata`; the Stripe-shaped record behind the mocked gateway.
- `order_items`: snapshot variant and department.

Keep: users, addresses, stores, staff, riders, rider locations/badges, orders, order activity logs, transactions, reviews, favourites, specials, promotions, banners, categories, recipes, careers, community posts, contact messages, audit logs, behavioural signals, tracking events, analytics.

Remove from the customer flow: age verification, membership number/joined-at, member-gated product information, "members-only" tags.

### 9.3 API surface

- Existing store/product/category/cart/order/rider/dispatch/tracking controllers carry over.
- Add service scoping to store and catalogue endpoints (`?service=express`, `?store=`), variant-aware product payloads, Nxiba filters (size, colour, gender), fuel-price endpoint, and pickup-location data.
- Reject cross-service carts and orders at validation (`PlaceOrderRequest`), not just in the client.
- Keep the integer-cents contract used by mobile.
- Remove or neutralise membership/age endpoints from the public flow.
- **Payments are Stripe-shaped and simulated in v1.** Keep the existing money model (`orders.payment_status` `pending|paid|refunded`, `PaymentStateMachine`, `Transaction` audit trail) and put a `PaymentGateway` contract in front of it with two drivers: `SimulatedStripeGateway` (default) and a `StripeGateway` stub enabled by config.
  - `POST /api/payments/intent` — create an intent for an order, return client secret + amount; requires an idempotency key.
  - `POST /api/payments/confirm` — confirm via the active driver; the simulator auto-confirms (with deterministic success/failure test rules), the Stripe driver would verify a webhook instead.
  - `POST /api/payments/webhook` — Stripe signature-verified handler, wired but disabled in v1.
  - Confirm is idempotent; refund transitions go through `PaymentStateMachine` and write a `Transaction`; no live keys, charges or real card data are handled.

### 9.4 Web (Next.js)

- Keep the route skeleton: public home, products, product detail, specials, recipes, stores, cart, account, rider, admin, operations.
- Remove the age gate and membership entry points.
- Add service-aware home: Kokstad hub hero, four service cards, store picker, Express late-night strip, Nxiba rail, fuel prices.
- Add `/nxiba` catalogue and product detail with variant picker and "collect at" messaging; separate Nxiba cart/checkout.
- Add `/fuel` with price board, station info, map and "order for the pump".
- Store pages show enabled services, hours, 24-hour badge and delivery radius.
- Checkout gains a payment step: card (a Stripe Elements-shaped mock form) or cash on delivery, with pending/success/failure/retry states using the brand async states.
- Replace Canna brand tokens, copy, imagery and metadata.

### 9.5 Mobile (Expo)

- Keep the customer app (browse, product, cart, checkout, orders, tracking, favourites, profile, store picker) and the rider app.
- Add service tabs/entry points for Groceries, Express, Nxiba and Fuel.
- Nxiba: variant picker, size/colour filters, click-and-collect messaging.
- Fuel: prices, station card, directions, Express add-ons.
- Checkout mirrors web: card (mock) or cash, with the same simulated confirm flow.
- Keep rider dashboard, route map, order detail, history and offline map proof.
- Rename app identity and replace the theme tokens.

### 9.6 Brand system integration

Single source of truth: `brand/tokens.ts` and `brand/geometry.ts` from `spargs-logo-library`.

- **Web:** port `geometry.ts`, `tokens.ts`, `SpargsLogo` (all 9 variants, 8 themes) and the CSS keyframes. Add `SpargsAdaptiveLogo` only where a static fallback is guaranteed; the default is vector.
- **Mobile:** port the geometry to `react-native-svg` (the studio already exports an RN snippet) and the state/morph logic to Reanimated 4. The app already ships `react-native-svg` and `react-native-reanimated`.
- **Loaders:** port the 6-bar sunrise indicator (inline/block/fullscreen), shimmer skeletons, and determinate/indeterminate progress bar to both platforms.
- **States:** port the state machine (`idle / nxiba / fuel / express / loading / success / error`) and the morph targets. Service navigation sets the brand state; loading and success are driven by real async state.
- **Transitions:** port the reduced-motion-aware View Transitions between tabs, the fly-to-cart choreography, the bottom sheet and the toast system. Web already has `motion`; do not add GSAP unless a specific effect cannot be expressed with the existing stack.
- **Gating:** port `useAnimationGate` (reduced motion, low-end device, shimmer/fly-to-cart permissions) and honour it everywhere.
- **Tokens:** generate CSS custom properties, Tailwind theme entries and RN theme tokens from the same source so web and mobile cannot drift.
- **Typography:** **Inter** is the UI typeface on web and native (self-hosted via `next/font` and `expo-font`). The logo wordmark remains the drawn logo asset, not text set in Inter. Type scale, weights and fallbacks live in one token file so approved brand fonts can replace Inter in one place.
- **Copy:** use the prototype tone map as a starting point, rewritten in Spargs' family-owned, local, no-nonsense voice.
- **Assets:** generate favicon, app icons, Apple touch icon, manifest and OG image from the master SVG.

### 9.7 Maps, routing and delivery

- Keep Valhalla routing, the routing controller, delivery-coordinate validation, ETA updates, rider location broadcasting, dispatch attempts and tracking.
- Keep delivery/pickup on orders; riders are store-scoped.
- Produce a **Kokstad** PMTiles pack and routing graph. Keep the existing offline-map proof and Ferrostar navigation tests as the acceptance pattern.
- Group stores outside Kokstad use the online path; the offline pack remains an optimisation, not a hard dependency.
- Express late-night delivery reuses the same dispatch system with store hours enforced at order placement.
- Fuel never enters dispatch.

### 9.8 Admin and operations

- Keep admin for stores, products, categories, inventory, orders, riders, staff, specials, banners, users, messages, health and audit.
- Add service toggles per store, variant management for Nxiba, per-store price overrides, fuel-price management, and Express availability/24-hour flags.
- Keep the operations dashboard, analytics, audit logs and dispatch console.
- Re-scope community posts to store news/updates; keep recipes as a supermarket content feature; keep careers.
- Rename rider-facing copy to "rider/runner" where the owner prefers it; the domain model stays `Rider`.

### 9.9 Data and seeding

- Import `checkstar/products_dataset/products.json` (270 products, 15 categories, images) through a repeatable `npm run seed:placeholder` script into categories/products/store stock.
- Rewrite brand references and re-price for Spargs. Mark every imported record `data_source=placeholder` so real data can replace it cleanly.
- **Placeholder data never ships public.** A production guard (environment check or `is_placeholder` filter) keeps placeholder products, images and stores out of any public build; the checkstar/Checkers photography stays development-only. Real Spargs data replaces it by slug.
- Seed the group stores from the owner's list; Kokstad is the hub with all four services. Coordinates and hours are placeholders until confirmed; only confirmed stores are active.
- Seed a curated Nxiba range (sample apparel with sizes/colours) and fuel grades/prices.
- Seed recipes, specials, banners, careers and community/news with Spargs-appropriate content.
- Real Spargs photography, catalogue, prices and store data replace placeholders before any public launch.

### 9.10 Testing and quality gates

- Keep the existing backend, web and mobile suites; update fixtures for store services, variants, fuel and service-scoped carts.
- Add tests for: cart isolation between main and Nxiba; cross-service order rejection; per-store price fallback; Express availability by store hours; Nxiba collection-store messaging; fuel price display; brand state transitions and reduced-motion fallbacks.
- Add payment tests: intent creation and idempotency; simulated success and failure; confirm is a no-op on repeat; refund transition writes a `Transaction`; no live Stripe credentials are required for dev, tests or CI.
- Keep the root `npm test`, `npm run typecheck`, and web build as the gate.
- Accessibility: loaders/async states announce politely; logo states are decorative with correct labels; colour contrast verified for the navy/orange palette on paper, white and dark surfaces.
- Performance: vector logo by default; skeletons and loaders respect reduced motion and low-end gating.

## 10. Phased delivery

0. **Scaffold** — copy, rename, fresh git, green build and tests.
1. **Brand foundation** — tokens, logo, loaders, states, transitions on web and mobile; strip Canna visual identity.
2. **Domain** — store services, departments, variants, fuel prices, per-store pricing, service-scoped carts/orders, and the simulated Stripe-shaped payment gateway; migrations and tests.
3. **Storefronts** — Groceries, Express, Nxiba, Fuel on web and mobile; home, navigation and checkout payment step.
4. **Delivery** — retarget maps/routing to Kokstad, verify rider/dispatch/tracking end to end.
5. **Admin and data** — service/variant/fuel admin, seed import, group store records.
6. **Polish** — copy, accessibility, performance, QA, launch checklist.

## 11. Decisions recorded

Owner confirmed the product, cart, fulfilment, placeholder and fuel calls on 2026-12-05.

- Start from a copy of `cannacollective` (approach A), new repo at `2026/spargs`.
- Keep the Canna delivery/rider/map stack.
- Four services; service sets vary by store; Kokstad hub enables all four.
- Grocery + Express share a basket; Nxiba has its own; Fuel is information + Express add-ons at the pump.
- Multi-store from the start, with per-store stock, price override and fulfilment rules.
- Navy/orange Spargs identity replaces the Canna palette.
- Brand assets, logo states, loaders and transitions come from the two Spargs libraries; no 3D/shader in the product.
- Placeholder catalogue from checkstar until real Spargs data arrives; import-scripted, flagged `data_source=placeholder` and blocked from production.
- Nxiba is a group-wide catalogue, click-and-collect only, bound to the stocking store; no inter-store transfers or Nxiba delivery in v1.
- Express supports counter pickup, pump pickup (forecourt stores) and in-hours delivery; fuel never enters dispatch.
- Only owner-confirmed stores are publicly active; Kokstad is the launch store.
- No real fuel prepayment or loyalty wallet in v1. Pump collection is an Express pickup point, not a fuel order.
- **Inter** is the UI typeface on web and native; the logo wordmark stays drawn artwork; type tokens are isolated so approved brand fonts can replace Inter in one place.
- **Payments are Stripe-shaped and simulated in v1** — no live keys, charges or real card data; cash on delivery remains available; a real Stripe driver is switched on by config later.

## 12. Left to the builder

- Exact migration names, column types and indexing.
- Final API contracts and TypeScript types.
- Whether store services are a JSON column or a pivot table (pivot is preferred if admin editing is required).
- Variant model details (size/colour taxonomy, SKU rules) and how Nxiba stock transfers work.
- Component structure, route naming and design-system file layout.
- Kokstad tile/graph generation steps and online fallback behaviour.
- How the import script maps checkstar categories to Spargs categories and handles images.
- Copywriting for the tone map and service pages.
- Which existing Canna docs and fixtures are kept, rewritten or deleted.
- Payment gateway contract details (intent/confirm/webhook payloads, idempotency, failure and refund rules) and the exact switch from the simulator to live Stripe.

## 13. Open questions for the owner

1. **Store service matrix** — exactly which of Mthatha (Kei, Sutherland, Madeira, Ikwezi), Beacon Bay, Butterworth, Engcobo, Idutywa and Mt Frere offer Nxiba, fuel or homeware? Needed before any store other than Kokstad goes public.
2. **Real data timing** — when will the Spargs catalogue, Nxiba range, fuel prices, store coordinates and trading hours be available? Decides whether launch is placeholder-led or data-led.
3. **Fuel scope** — is v1 information + Express pump collection sufficient, or is fuel prepayment required at launch?
4. **Domain, phone numbers, support email** — needed for metadata, contact pages and transactional mail.

Deferred, not v1: Nxiba delivery from a central store, inter-store transfers, loyalty wallet, real fuel prepayment.
