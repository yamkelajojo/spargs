# Analytics Overhaul — Design Brief & Decisions

**Status:** Decisions confirmed by the owner 2026-12-21 (grilling session)
**Scope owner:** Admin analytics surface (`/admin/analytics`), shared chart components and the backend analytics contract. Customer-side search improvements are Phase 2.
**Repository:** `C:\Users\Acer\Documents\Software\2026\spargs`

---

## 1. Context and problem

The current Analytics page (`frontend/src/app/(admin)/admin/analytics/page.tsx`, 157 lines) is:

- four KPI cards (Revenue, Orders, Avg Order Value, Active Riders) with no comparison context;
- four Chart.js charts (Revenue over time, Orders by hour, Top Products, Rider Utilization);
- a row of search-query chips;
- period tabs `7d / 30d / 90d` and a developer store selector.

The backend (`backend/app/Services/AnalyticsService.php`) exposes only:

- Sales: `revenue_over_time`, `orders_by_hour`, `total_revenue`, `total_orders`, `avg_order_value`
- Products: `top_products`, `search_queries`
- Riders: `rider_utilization`, `fleet_summary`

An impeccable critique recorded these failures:

1. **No single purpose** — the `/operations` page is a live command center; the `/admin/analytics` page is a thin dashboard. Neither is a complete answer.
2. **Charts are decorative, not diagnostic** — no previous-period comparison, no target, no anomaly, no drill-down.
3. **No hierarchy of insight** — every number has the same weight; nothing answers "what should I do about it?".
4. **No interaction** beyond hover — no filters, comparison toggle, export, or drill-down.
5. **Design-system drift** — arbitrary colors (`#16A34A`, `#F58220`, `#CA8A04`, `#2563EB`, `#7C3AED`) instead of `brand/tokens.ts` values.
6. **No export** — impossible to take the data away.
7. **No narrative** — numbers without "where we are / where we should be / the gap / the action".
8. **Fake data in places** — e.g. rider `total_distance` is computed as `deliveries × 5.2 km`, not real distance.

**Design north star (owner's brief):** purposeful like Johnny Ive's Apple work. Every element must have a reason to exist. Intuitive, interactive, useful.

---

## 2. Goals

- Rebuild Analytics as a purposeful, interactive page that answers real retail questions.
- Extend the backend so every displayed stat is computed from real data.
- Stay inside the Spargs design system (`brand/tokens.ts`: navy `#00468B`, orange `#F37021`, paper `#F8FAFC`, Inter).
- Use available open-source libraries from `C:\Users\Acer\.opensrc` instead of re-inventing wheels.
- Remove fake/estimated metrics that mislead.

## 3. Non-goals (v1)

- Rebuilding the other admin CRUD screens (products, stores, riders, banners…).
- Chain-wide "All stores" aggregation (deferred; per-store view only).
- PDF export.
- Live polling on the analytics page.
- Search autocomplete on the customer storefront (Phase 2).

---

## 4. Decisions (confirmed by the owner)

| # | Decision | Choice |
|---|----------|--------|
| D1 | Deliverable boundary | Analytics page first; shared chart/stat components upgraded with it. Other admin screens untouched. |
| D2 | Depth | **Full-stack expansion** — backend analytics contract grows, frontend built against real data. |
| D3 | v1 section inventory | Nine sections approved (see §5). |
| D4 | Metric definitions | Approved (see §6) with the honesty rule: missing data is stated, never rendered as a misleading zero. |
| D5 | Visualization stack | **Custom d3 + React SVG charts**, themed with Spargs tokens. Existing in-repo UI primitives (Select, Tooltip, Modal, Popover) for controls, drawing on shadcn patterns. `exceljs` for export. `motion`/`anime` for micro-animation. No heavyweight chart framework. |
| D6 | API shape | **One consolidated endpoint**: `GET /api/operations/analytics?period=30d&store_id=…` returns the whole page payload. Drill-down lists may get small separate endpoints later. |
| D7 | Customer search improvements | **Phase 2** of this effort (after the Analytics page ships): navbar search on the customer site, ranked/smart search, zero-result logging. |
| D8 | Export | **One Excel export** of the whole page: one sheet per section, generated client-side from the same payload the page renders. |
| D9 | Freshness | **On-demand** only: fetch on load, on period/store change, and via an explicit Refresh button with a "last updated" line. No background polling. |
| D10 | Layout | **One scrolling story** with a sticky control bar (period, store, refresh, export) and a slim section rail for jumping. |
| D11 | Developer store view | **Per-store only** in v1 (no "All stores" aggregate). |

### Deferred / open

- **Access control** ("who the system is meant for") was explicitly deferred by the owner; the existing role gate (`store_owner, store_manager, logistics_officer, developer`) is kept unchanged.
- Whether `/operations` is later folded into the same analytics experience (possible second surface sharing components).

---

## 5. Approved v1 section inventory

Narrative order, top to bottom:

| # | Section | What it answers |
|---|---------|-----------------|
| 1 | **Overview KPIs** | Revenue, orders, units sold, average basket, customers — each with Δ vs the previous period |
| 2 | **Revenue & Units over time** | Trend chart with a Revenue/Units toggle and previous-period comparison |
| 3 | **Top Products** | Ranked items with revenue/units toggle and share bars |
| 4 | **Sales by Category** | Category share of sales with change vs the previous period |
| 5 | **Order Mix** | Delivery vs pickup, card vs cash on delivery, new vs returning customers, average basket per segment |
| 6 | **Delivery Promise** | Pickup→door time vs the promised ETA, on-time %, distribution |
| 7 | **Delivery Fleet** | Per-rider workload, availability, distance, speed, reliability |
| 8 | **Cancelled Orders** | Count and rate, reasons, lost revenue |
| 9 | **Search Intelligence** | Top terms, zero-result terms, trending |

The reference images in `C:\Users\Acer\Documents\Software\Just\analytics_examples` illustrate *what* stats are wanted; they are **not** a visual template. The page is charted in the Spargs design language.

---

## 6. Approved metric definitions

| Metric | Definition |
|--------|-----------|
| Revenue | Sum of `orders.total` for non-cancelled orders placed in the period. A separate "collected" figure shows only `payment_status = paid`. |
| Units | Sum of `order_items.quantity` on those same orders. |
| Δ vs previous period | Same-length window immediately before (30d → previous 30d), same store. |
| New vs returning | New = customer had no order before this period; returning = had one. |
| Delivery promise | Promised = `orders.eta`; actual = delivered timestamp. On-time % = delivered ≤ promised. |
| Cancelled reasons | Grouped from `order_activity_logs.metadata.reason` (customer cancel, no rider, outside radius, stock, …) plus lost revenue. |
| Category share | `order_items` → product → category revenue share, with Δ vs previous period. |
| Rider distance | Real distance summed from `rider_locations` GPS trail per order; the `deliveries × 5.2 km` estimate is removed. |
| Rider reliability | On-time %, completion rate, average pickup→door minutes. |
| Search terms | From `user_tracking_events` where `event_type = search`. |
| Zero-result searches | Requires search to log its result count (Phase 2 logging change); until then the UI states the limitation. |

Honesty rule: when a metric cannot be computed from existing data, the UI says so explicitly.

---

## 7. Technical design

### 7.1 Backend contract

```
GET /api/operations/analytics?period={7d|30d|90d}&store_id={int}
Auth: role:store_owner,store_manager,logistics_officer,developer (existing gate)
Response (object) sections:
  kpis:            revenue, revenue_previous, revenue_delta_pct, collected,
                   orders, orders_previous, units, units_previous,
                   avg_basket, customers, new_customers, returning_customers
  timeseries:      [{ date, revenue, units, orders, revenue_previous? }]
  top_products:    [{ id, name, revenue, units, orders, share }]   (+ revenue/units]
  categories:      [{ id, name, revenue, share, delta_pct }]
  order_mix:       { fulfilment: {delivery, pickup}, payment: {card, cash},
                     customer: {new, returning},
                     avg_basket_by: { delivery, pickup, card, cash } }
  delivery:        { promised_minutes, avg_minutes, on_time_pct, p50, p90,
                     late_orders, delivered_count }
  fleet:           [{ rider_id, name, available, deliveries, distance_km,
                      avg_minutes, on_time_pct, completion_pct }]
  cancellations:   { count, rate_pct, lost_revenue,
                     reasons: [{ reason, count, lost_revenue }] }
  search:          [{ query, count }]
```

Implementation notes:

- Extend `AnalyticsService` with one `getOverview(int $storeId, string $period)` composed of small private query methods; keep the existing three methods working (or fold them in without breaking callers).
- Group days in the `Africa/Johannesburg` timezone.
- Exclude cancelled orders from revenue/units; count them in the cancellation section.
- Rider distance from `rider_locations` (order-scoped), fallback: none displayed.
- Delivery promise uses `orders.eta` when present; otherwise the promised value is reported as unavailable for that order.

### 7.2 Frontend

- Rebuild `/admin/analytics` as the single scrolling story with:
  - sticky control bar (period selector, store selector for developers, Refresh, Export, last-updated);
  - slim section rail;
  - one section component per inventory item under `frontend/src/components/analytics/`.
- Charts: d3 (`d3-scale`, `d3-shape`, `d3-array`, `d3-transition`) rendered as React SVG components, themed from `brand/tokens.ts` (navy primary, orange accent, mist/paper neutrals, success/warning/error semantics). No chart framework.
- Controls reuse existing primitives in `frontend/src/components/ui/` (Select, Tooltip, Modal, Popover), styled with the design system.
- Loading skeletons per section; empty and error states per section; a section whose data is unavailable explains why.
- Export: `exceljs` builds one workbook with one sheet per section from the loaded payload.

### 7.3 Dependencies

- `d3` (+ `@types/d3`) and `exceljs` are available locally in `.opensrc` (`d3/d3/7.9.0`, `exceljs/exceljs/4.4.0`) and will be added to `frontend` dependencies.
- No new chart framework. Existing Chart.js remains for other screens until they migrate; the new analytics surface does not use it.

---

## 7.4 Chart plan (design decision per section)

All charts are authored SVG (d3 scales/shapes into React), coloured only from `brand/tokens.ts`.

| Section | Form | Interaction |
|---|---|---|
| Overview | Statement band: one revenue figure + delta chip, then Orders / Units / Avg basket / Customers with a plain divider grid (no icon cards) | — |
| Sales over time | Area chart, navy fill, dashed mist previous-period line | Revenue/Units toggle; hover crosshair; readout caption under the plot |
| Top products | Ranked rows with share bars | Revenue/Units toggle |
| Sales by category | Donut ring + legend with change vs previous | Hover links ring segment and legend row |
| Order mix | Three proportion bars (fulfilment, payment, customer) | Native title on segments |
| Delivery promise | Bullet gauge for on-time % + stat grid (avg, p50, p90, late, delivered) | — |
| Delivery fleet | Table: availability dot, workload, GPS distance; rider links to `/admin/riders` | Sorted by deliveries |
| Cancelled orders | Headline count/rate/lost revenue + ranked reason bars in warning colour | — |
| Search | Ranked term bars | — |

## 8. Phase plan

**Phase 1 (this effort, first): Analytics overhaul**
1. Backend: analytics overview contract + queries + tests.
2. Frontend: chart primitives on d3 + design-system theming.
3. Frontend: the nine sections, sticky bar, rail, export, states.
4. Verification: backend tests, frontend tests, typecheck, visual check desktop + mobile.

**Phase 2 (after Phase 1): Customer search improvements**
- Navbar search field/icon on the customer side (web; mobile already has a search screen).
- Ranked/smart search: research best approaches (Laravel database full-text, trigram/LIKE ranking, Laravel Scout with the database driver, or a vector/keyword hybrid) before choosing.
- Zero-result logging feeding the Search Intelligence section.

---

## 9. Definition of done (Phase 1)

- Every v1 section renders real data from the new endpoint, with Δ vs previous period where defined.
- No fake or estimated metric remains on the page.
- Every color used comes from the Spargs token system.
- Excel export matches the screen exactly.
- Reduced-motion respected; sections keyboard reachable.
- Backend suite, frontend suite, typecheck and build all green.
