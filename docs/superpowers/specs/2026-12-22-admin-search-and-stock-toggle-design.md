# Admin search palette + stock status toggle - design

Date: 2026-12-22
Status: proposed (awaiting approval)

## Intent

Admins (developer, store owner, manager, logistics) need to find things
across the whole admin area without visiting each page: an order, a
product (and the orders it appears in), a rider, a customer. The
interaction is modelled on the anime.js documentation search the user
shared: a centered palette, filter tabs, colour-accented grouped
results, keyboard-first.

Separately, the inventory page pretends to count units. This system does
not manage stock counts; a manager should simply declare a product in
stock or out of stock, with a confirmation modal.

## Goals

- One search entry point in the admin shell (Ctrl/Cmd+K and a nav button).
- Search orders, products (with their orders), riders, customers/staff,
  specials and stores.
- Clicking a product opens a product modal inside admin - never navigates
  the admin out to the storefront.
- Inventory rows get an In stock / Out of stock toggle with a confirm
  modal. Out of stock = `is_available: false` for the store; the product
  stays visible in admin with a badge. In stock flips it back.

## Non-goals

- No inventory counting, no stock number editing changes (the existing
  numeric editor and the ordering pipeline's stock checks stay as-is).
- No fuzzy/typo tolerance in v1 (substring, case-insensitive, ranked).
- No global search for customers on the storefront; admin only.

## Anti-goals

- A palette that leaves admin context (e.g. navigating to `/products/:slug`).
- Search that silently returns nothing when the backend fails - errors
  must be visible.
- Counting units in the palette or inventory toggle.

## Constraints

- Role scoping must reuse the existing admin guards: a manager must not
  see riders/orders outside their store; developer sees all.
- Must follow the Spargs design system (`frontend/src/brand/tokens.ts`)
  and reuse UI primitives (the animated `Modal`, `Select`, icons).
- SQLite in dev, MySQL-compatible queries in production.
- Existing test suites must stay green.

## Approaches

- **A. One backend search endpoint + purpose-built palette (picked).**
  `GET /api/admin/search` returns all groups in one round-trip; the
  product→orders join is one SQL query; ranking lives in one place.
- B. Frontend fan-out over existing list endpoints - rejected: 4+
  requests per keystroke, inconsistent matching, no product→orders join.
- C. Command-framework with providers - rejected for v1: over-engineered;
  can grow out of A later because the endpoint is already grouped.

## Decisions already made together

- Product results: product + its orders, expandable. Clicking the product
  opens a modal (none exists in admin today, so we build one).
- Out of stock: mark unavailable, stay visible in admin.

## The design

### Backend

`GET /api/admin/search?q=...` in a new `Admin\SearchController`,
`auth:sanctum` + staff roles (developer, store_owner, store_manager,
logistics_officer). `q` min length 2, max 100. Five items per group,
each with a total count:

```json
{
  "query": "navy",
  "orders":   { "total": 12, "items": [{ "id", "order_number", "status", "total", "customer_name", "created_at" }] },
  "products": { "total": 3,  "items": [{ "id", "name", "slug", "image", "price", "category", "unit", "is_available",
                                        "orders": [{ "id", "order_number", "status", "created_at" }] }] },
  "riders":   { "total": 1,  "items": [{ "id", "name", "email", "store", "is_suspended", "is_approved" }] },
  "people":   { "total": 2,  "items": [{ "id", "name", "email", "role" }] },
  "specials": { "total": 0,  "items": [{ "id", "title", "slug", "is_active" }] },
  "stores":   { "total": 0,  "items": [{ "id", "name", "slug" }] }
}
```

- Orders match `order_number` or customer name/email; products match
  name/slug/description; riders and people match name/email; specials
  title; stores name.
- Every order-related group is scoped to the caller's store unless
  developer (same as `OperationsController`/`RiderController`).
- Product `orders` are the most recent orders containing that product
  (any non-cancelled status), reusing `order_items.product_id`.

### Authorization matrix (confirmed with the user: mirror the pages)

| Group    | Developer | Store owner/manager | Logistics officer |
|----------|-----------|---------------------|-------------------|
| Orders   | all stores | own store           | own store         |
| Riders   | all        | own store + unassigned | own store + unassigned |
| Products | all        | whole catalogue (availability pill for own store) | same |
| Specials | all        | own store           | hidden            |
| People   | all        | hidden              | hidden            |
| Stores   | all        | hidden              | hidden            |

Groups a role cannot open in admin must not appear in their palette,
so no result is a dead end. "People" = customers + staff (riders are
their own group; nobody appears twice). `/admin/users` and
`/admin/stores` are developer-only today, hence those groups.

### Builder calls (settled, listed for review)

- **Developer store context:** `AdminNav` has no store picker, so in v1
  the endpoint takes no `store_id`. Developers get chain-wide results;
  the product modal shows "Availability varies by store" instead of a
  pill, and order results simply navigate to `/admin/orders` (the
  developer picks a store there as they do today).
- **Order rows navigate only** in v1 - no `?order=` focus/scroll/expand;
  `/admin/orders` has no focus support today and adding it is separate work.
- **People fields:** name, email, role only (no phone/address in the palette).
- Ranking inside a group: prefix match first, then alphabetical; orders
  by created_at desc after a number match.


### Frontend

- `AdminCommandPalette` (in `src/components/admin/`), mounted in
  `AdminNav`, opened by Ctrl/Cmd+K or a search button; closes on Esc,
  backdrop click, or navigation.
- One debounced (200 ms) query via a new `useAdminSearch` hook.
- Tabs: All / Orders / Products / Riders / People. Colour accent per
  entity from Spargs tokens (orders primary, products accent, riders
  green, people violet, specials amber).
- Keyboard: ↑/↓ moves, Enter activates, Esc closes, Tab cycles tabs.
  Active row is highlighted; screen readers get `aria-activedescendant`.
- Rows: orders → `/admin/orders` (with the order focused); products →
  product modal (expandable orders list); riders → `/admin/riders`;
  people → `/admin/users`; specials → `/admin/specials`.
- `ProductQuickView` modal: image, name, category, unit, price,
  availability pill for the active store, variants count, and an
  "Open in Products admin" link. Built on the existing `Modal`.
- Empty, loading (skeleton rows), error ("Search is unavailable right
  now." + retry) states are explicit.

### Inventory toggle

- Each row on `/admin/inventory` gets an In stock / Out of stock button
  (green/red pill + icon). Clicking opens a confirm modal ("Mark X out of
  stock? Customers won't be able to buy it at this store until it's back
  in stock.") with Cancel / Confirm.
- Confirm calls the existing `updateStoreInventory` with
  `{ is_available: !item.is_available }`; success invalidates the list
  and toasts; failure toasts the API message.
- The numeric stock editor stays untouched.

## Testing

- Backend: `AdminSearchTest` - role scoping (manager vs developer),
  product→orders join, empty query, min length, group limits, matching.
- Frontend: palette component tests (tabs, keyboard, product expand +
  modal, error state), inventory toggle tests (button state, confirm
  modal, API call payload).
- Typecheck + production build.

## Left to the builder

- Exact ranking tie-breakers inside each group.
- Palette visual polish details (width, blur, tab animation timing).
- Where the product modal gets its extra fields from (reuse the products
  list payload vs. the existing `getAdminProduct` endpoint if present).
