# GPX Trail Export Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a customer/rider download an order's rider trail as a valid GPX 1.1 file from the backend and from a "Download GPX" button on the mobile order-detail screen.

**Architecture:** On the backend, a pure `GpxService` renders GPX XML from the same point data the JSON trail endpoint already uses; a small pure-PHP `PolylineDecoder` converts Valhalla's encoded shape into `<rtept>` values. A new controller method reuses extracted helpers so JSON and GPX endpoints share one query/match path. On mobile, `createApiClient` gains a `getText` method that reuses the existing auth/refresh/retry machinery, a thin `apiClient` export fetches the XML, a `gpxFile` helper writes/shares it via Expo, and `OrderDetailScreen` shows the action.

**Tech Stack:** Laravel 11 / PHP 8.2 / PHPUnit 11 (backend); React Native 0.88 / Expo SDK 58 / TypeScript / Jest / TanStack Query (mobile).

**Spec:** `docs/superpowers/specs/2026-11-17-gpx-trail-export-design.md`

## Global Constraints

- Backend: PHP `^8.2`, Laravel `^11.31`, PHPUnit `^11`. Do **not** add Composer packages — implement the polyline decoder in pure PHP.
- Backend tests: `CACHE_STORE=array`, `DB_CONNECTION=sqlite` in-memory. Never contact a real Valhalla; use `Http::fake()` and `Config::set('routing.provider', 'valhalla'|'haversine')`.
- GPX root must be exactly `<gpx version="1.1" creator="CannaCollective" xmlns="http://www.topografix.com/GPX/1/1">` preceded by `<?xml version="1.0" encoding="UTF-8"?>`.
- Empty trail (no rider / no points) returns **HTTP 200** with a well-formed GPX document: an empty `<trkseg>`, no `<rte>`.
- Mobile: Expo SDK 58; add Expo modules with `npx expo install expo-file-system expo-sharing` (do not hand-edit version numbers). Download action is **native-only** (`Platform.OS !== 'web'`).
- Mobile download must flow through `createApiClient`'s `request` path so 401 → `onUnauthorized()` → token refresh → one retry is reused, not reimplemented.
- All pre-existing gates stay green: G1/G2 typechecks, G3 backend suite, G6 frontend suite, G7 mobile suite (`node scripts/verify-gate.mjs <gate>`).

## Review Focus

- **401 during GPX fetch** must refresh + retry once, not silently fail → Task 4 test: `getText` on a 401 calls `onUnauthorized` and retries with the new token.
- **Another customer's order** must not leak trail data → Task 3 test: non-owner gets 403.
- **No rider / no points** must yield an empty-but-valid GPX and hide the mobile button → Task 3 test (no-rider 200 empty GPX) + Task 5 UI test (button absent).
- **XML-special characters in the order number** must be escaped so the document stays well-formed → Task 2 test: name containing `&` and `<` is escaped.
- **Valhalla unavailable / invalid response** must not 500 the download; fall back to GPS-only GPX → Task 3 test: faked Valhalla 500 still returns 200 with `<trkpt>` and no `<rte>`.

---

### Task 1: PolylineDecoder (backend)

**Files:**
- Create: `backend/app/Services/PolylineDecoder.php`
- Test: `backend/tests/Unit/PolylineDecoderTest.php`

**Interfaces:**
- Produces: `PolylineDecoder::decode(string $encoded, int $precision = 5): array` returning a list of `['lat' => float, 'lon' => float]` in decoded order. Task 2 consumes this.

- [ ] **Step 1: Write the failing test**

`backend/tests/Unit/PolylineDecoderTest.php` (namespace `Tests\Unit`, extends `PHPUnit\Framework\TestCase`):
- `test_decodes_known_polyline_at_precision_five`: decode `_p~iF~ps|U_ulLnnqC_mqNvxq`@` and assert it equals `[[38.5,-120.2],[40.7,-120.95],[43.252,-126.453]]` with delta `0.00001` (the canonical Google example).
- `test_decodes_at_precision_six`: decode a short precision-6 string of your choosing that you first verify by encoding two known Durban points, then assert the two coordinates within `0.000001`.
- `test_empty_string_returns_empty_array`: `decode('') === []`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && php artisan test tests/Unit/PolylineDecoderTest.php`
Expected: FAIL — class not found.

- [ ] **Step 3: Implement `PolylineDecoder::decode`**

Standard Google encoded-polyline algorithm: iterate characters, accumulate shifts of 5 bits, apply the `~` complement and sign fold (`$v & 1 ? ~($v >> 1) : ($v >> 1)`), scale by `10^precision`, producing alternating lat/lon deltas. Handle empty input by returning `[]`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend && php artisan test tests/Unit/PolylineDecoderTest.php`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/app/Services/PolylineDecoder.php backend/tests/Unit/PolylineDecoderTest.php
git commit -m "feat(backend): add precision-aware polyline decoder"
```

---

### Task 2: GpxService (backend)

**Files:**
- Create: `backend/app/Services/GpxService.php`
- Test: `backend/tests/Unit/GpxServiceTest.php`

**Interfaces:**
- Consumes: `PolylineDecoder::decode(string, int): array` (Task 1).
- Produces: `GpxService::build(array $points, ?string $matchedGeometry = null, int $matchedPrecision = 6, string $name = 'Order trail'): string`. `$points` is a list of `['latitude' => float, 'longitude' => float, 'recorded_at' => ?string]` (ISO-8601 strings, as produced by the JSON trail endpoint). Returns a GPX 1.1 XML string.

- [ ] **Step 1: Write the failing test**

`backend/tests/Unit/GpxServiceTest.php` (namespace `Tests\Unit`):
- `test_builds_well_formed_gpx_with_track_points_and_times`: call `build()` with two points whose `recorded_at` are `2026-11-17T10:00:00Z` / `2026-11-17T10:05:00Z`; assert the string starts with the exact XML declaration + root from Global Constraints, contains `<trk><trkseg>`, exactly two `<trkpt lat="-29.8500000" lon="31.0200000">`-style elements (lat/lon formatted to 7 decimals), both `<time>` values, `<metadata><name>Order trail</name></metadata>`, and is parseable by `simplexml_load_string` (no warnings).
- `test_includes_route_when_matched_geometry_present`: pass a known encoded polyline plus its precision; assert at least one `<rtept` appears.
- `test_empty_points_produce_empty_track_and_no_route`: `build([], null)` parses as XML, contains `<trkseg/>`, contains no `<trkpt` and no `<rtept`.
- `test_escapes_xml_special_characters_in_name`: `build([], null, 6, 'Order A & B <x>')` parses as XML and the `<name>` text equals `Order A & B <x>`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && php artisan test tests/Unit/GpxServiceTest.php`
Expected: FAIL — class not found.

- [ ] **Step 3: Implement `GpxService::build`**

Use `XMLWriter` (open memory, `startDocument('1.0', 'UTF-8')`, `startElement('gpx')`, write the three attributes, `writeElement('metadata'/'name')`, `trk`/`trkseg`, one `trkpt` per point with `lat`/`lon` attributes formatted `number_format((float)$p['latitude'], 7, '.', '')` and a `time` child when `recorded_at` is set, then optional `rte` with `rtept` values decoded via `PolylineDecoder`; `endDocument()`, return `outputMemory(true)`). XMLWriter handles escaping. Do not emit `<ele>`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend && php artisan test tests/Unit/GpxServiceTest.php`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/app/Services/GpxService.php backend/tests/Unit/GpxServiceTest.php
git commit -m "feat(backend): add GPX 1.1 trail builder"
```

---

### Task 3: GPX endpoint + controller refactor (backend)

**Files:**
- Modify: `backend/app/Http/Controllers/Api/OrderController.php` (add `use App\Services\GpxService;`, extract two private helpers, add `riderTrailGpx`)
- Modify: `backend/routes/api.php` (add the route next to line 68)
- Test: `backend/tests/Feature/RiderLocationTest.php` (append a `GET /orders/{id}/rider-trail/gpx` describe block using the existing `makeStore`/`makeCustomer`/`makeRider`/`makeOrder` helpers)

**Interfaces:**
- Consumes: `GpxService::build(array $points, ?string $matchedGeometry, int $matchedPrecision, string $name): string` (Task 2).
- Produces: `GET /api/orders/{id}/rider-trail/gpx` returning `200 application/gpx+xml; charset=utf-8` with `Content-Disposition: attachment; filename="order-{id}-trail.gpx"`.

- [ ] **Step 1: Write the failing feature tests**

Append to `backend/tests/Feature/RiderLocationTest.php`:
- `test_customer_can_download_order_scoped_rider_trail_as_gpx`: set `Config::set('routing.provider','haversine')`; create store/customer/rider/order and two `RiderLocation` rows with `order_id` set (plus one decoy with `order_id = null`); `actingAs($customer)->get("/api/orders/{$order->id}/rider-trail/gpx")`; assert `200`, `assertHeader('Content-Type', 'application/gpx+xml; charset=utf-8')`, `assertHeader('Content-Disposition', 'attachment; filename="order-'.$order->id.'-trail.gpx"')`, `assertSee('<trkpt', false)`, `assertSee('-29.8500000', false)`, and `assertDontSee('-29.9999', false)` (decoy excluded).
- `test_gpx_download_is_empty_but_valid_when_order_has_no_rider`: order with no rider; assert `200`, response parses with `simplexml_load_string`, contains `<trkseg/>` and no `<trkpt`.
- `test_cannot_download_other_customers_order_trail_gpx`: non-owner `actingAs(...)->get(gpx url)` → `assertForbidden()`.
- `test_gpx_download_omits_route_when_valhalla_fails`: `Config::set('routing.provider','valhalla')`, `Config::set('routing.valhalla_base_url','http://valhalla.test')`, `Http::fake(['valhalla.test/*' => Http::response([], 500)])`; two points; assert `200`, `assertSee('<trkpt', false)`, `assertDontSee('<rtept', false)`. Reset config in the test's `finally` or rely on `RefreshDatabase` + per-test config isolation.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd backend && php artisan test tests/Feature/RiderLocationTest.php --filter=gpx`
Expected: FAIL — 404 / method not found.

- [ ] **Step 3: Extract shared helpers and add the route + method**

In `OrderController`:
- Add `use App\Services\GpxService;`.
- Add private `collectRiderTrailPoints(Order $order): array` — returns `[]` when `$order->rider_id === null`; otherwise runs the existing `where('rider_id',…)->where('order_id',…)->orderByDesc('recorded_at')->limit(120)->get(...)->reverse()->values()` query and maps to `['latitude'=>(float)…, 'longitude'=>(float)…, 'recorded_at'=>…toISOString()]`.
- Add private `matchRiderTrail(array $points, int $orderId): ?array` — returns `null` when `count($points) < 2`; otherwise reproduces the existing `Cache::remember("order-rider-trail:{$orderId}:{$latest}:".count($points), now()->addSeconds(10), fn () => app(RoutingService::class)->matchTrace($points))` wrapped in the existing `try/catch (\Throwable)` + `report($e)`.
- Rewrite `riderTrail()` to call these two helpers and return **exactly** its current JSON shape (no rider → `['data' => null]`), preserving all existing assertions.
- Add `public function riderTrailGpx(Request $request, int $id): \Illuminate\Http\Response` — authorize with the same `$request->user()->cannot('view', $order)` check; collect points + matched trail; build with `app(GpxService::class)->build($points, $matched['geometry'] ?? null, $matched['geometry_precision'] ?? 6, $order->order_number)`; return `response($xml, 200)->header('Content-Type','application/gpx+xml; charset=utf-8')->header('Content-Disposition','attachment; filename="order-'.$order->id.'-trail.gpx"')`.
- In `routes/api.php`, directly after line 68 add `Route::get('/orders/{id}/rider-trail/gpx', [OrderController::class, 'riderTrailGpx'])->middleware('throttle:30,1');`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd backend && php artisan test tests/Feature/RiderLocationTest.php`
Expected: PASS (all original trail tests + the four new GPX tests).

- [ ] **Step 5: Commit**

```bash
git add backend/app/Http/Controllers/Api/OrderController.php backend/routes/api.php backend/tests/Feature/RiderLocationTest.php
git commit -m "feat(backend): add order rider-trail GPX download endpoint"
```

---

### Task 4: Authenticated text fetch on the mobile API client

**Files:**
- Modify: `mobile/src/lib/api.ts` (thread a `text` flag through `request`, add `getText` to the returned client)
- Test: `mobile/src/lib/__tests__/api.test.ts`

**Interfaces:**
- Produces: `ApiClient.getText(path: string, params?: QueryParams, auth?: boolean): Promise<string>` — returns the raw response body as text; uses the same `request` path (token header, 401 refresh/retry, timeouts, offline handling, retries).

- [ ] **Step 1: Write the failing test**

In `mobile/src/lib/__tests__/api.test.ts` add a `textResponse` helper returning a `Response`-like object with `ok`, `status`, and `text: () => Promise.resolve('<gpx/>')` (no `json` method), then add tests:
- `getText returns the raw body as a string`: with a 200 `textResponse`, `await api.getText('/orders/42/rider-trail/gpx', undefined, true)` equals `'<gpx/>'`.
- `getText attaches the Bearer token for auth calls`: capture headers as the existing token test does; assert `{ Authorization: 'Bearer tok-1' }`.
- `getText refreshes and retries on 401`: `getToken` returns `'old'` initially then `'new'` after `onUnauthorized` is called; first `fetchFn` call returns 401 text response, second returns 200 `'<gpx/>'`; assert result `'<gpx/>'`, `onUnauthorized` called once, and `fetchFn` called twice with the second Authorization `Bearer new`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd mobile && npx jest src/lib/__tests__/api.test.ts`
Expected: FAIL — `api.getText is not a function`.

- [ ] **Step 3: Implement `getText`**

In `api.ts`, extend `request<T>(method, path, body, auth, params, attempt = 0, text = false)`: when `text` is true use `await response.text()` as `payload`, else keep `await response.json().catch(() => null)`. Thread `text` through every recursive `request(...)` call (401 retry and retryable-status/timeout/network retries). Add to the returned object: `getText: <T = string>(path: string, params?: QueryParams, auth = false) => request<T>('GET', path, undefined, auth, params ?? {}, 0, true)`. Do not change the behaviour of `get`/`post`/`patch`/`put`/`delete`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd mobile && npx jest src/lib/__tests__/api.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add mobile/src/lib/api.ts mobile/src/lib/__tests__/api.test.ts
git commit -m "feat(mobile): add authenticated text fetch to API client"
```

---

### Task 5: Mobile dependencies, download helper, and OrderDetailScreen action

**Files:**
- Modify: `mobile/package.json`, `mobile/package-lock.json` (via `npx expo install`)
- Create: `mobile/src/lib/gpxFile.ts`
- Create: `mobile/src/lib/__tests__/gpxFile.test.ts`
- Modify: `mobile/src/lib/apiClient.ts` (add `downloadOrderRiderTrailGpx`)
- Modify: `mobile/src/lib/queryKeys.ts` (add `orderRiderTrail`)
- Modify: `mobile/src/features/orders/OrderDetailScreen.tsx`
- Test: `mobile/src/features/orders/__tests__/OrderDetailScreen.test.tsx`

**Interfaces:**
- Consumes: `ApiClient.getText` (Task 4); `fetchOrderRiderTrail(orderId): Promise<ApiRiderTrail | null>` (existing); `ApiRiderTrail.points` (existing).
- Produces: `downloadOrderRiderTrailGpx(orderId: number | string): Promise<string>` and `saveAndShareGpx(xml: string, filename: string): Promise<void>`.

- [ ] **Step 1: Install dependencies**

Run: `cd mobile && npx expo install expo-file-system expo-sharing`
Expected: both appear in `package.json` dependencies at SDK-58-compatible versions; lockfile updated. No `app.json` plugin entries needed.

- [ ] **Step 2: Write failing tests for the file helper**

`mobile/src/lib/__tests__/gpxFile.test.ts`:
```ts
const write = jest.fn().mockResolvedValue(undefined);
const shareAsync = jest.fn().mockResolvedValue(undefined);
const isAvailableAsync = jest.fn().mockResolvedValue(true);
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache://' },
  File: jest.fn().mockImplementation(() => ({ write, uri: 'cache://order-42-trail.gpx' })),
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync,
  shareAsync,
}));
```
Import `saveAndShareGpx` from `../gpxFile` and add tests:
- `writes the XML to the cache directory`: `await saveAndShareGpx('<gpx/>', 'order-42-trail.gpx')`; assert `File` constructed with `('cache://', 'order-42-trail.gpx')` and `write('<gpx/>', 'utf8')`.
- `shares the written file with the GPX MIME type`: assert `shareAsync('cache://order-42-trail.gpx', expect.objectContaining({ mimeType: 'application/gpx+xml' }))`.
- `throws a clear error when sharing is unavailable`: `isAvailableAsync.mockResolvedValue(false)`; `await expect(saveAndShareGpx(...)).rejects.toThrow(/sharing/i)`; assert `shareAsync` not called.

- [ ] **Step 3: Run the failing test**

Run: `cd mobile && npx jest src/lib/__tests__/gpxFile.test.ts`
Expected: FAIL — cannot find module `../gpxFile`.

- [ ] **Step 4: Implement the helper and apiClient export**

`mobile/src/lib/gpxFile.ts`:
```ts
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function saveAndShareGpx(xml: string, filename: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device');
  }
  const file = new File(Paths.cache, filename);
  await file.write(xml, 'utf8');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/gpx+xml', dialogTitle: 'Rider trail (GPX)' });
}
```
In `mobile/src/lib/apiClient.ts` add, next to `fetchOrderRiderTrail`:
```ts
export async function downloadOrderRiderTrailGpx(orderId: number | string): Promise<string> {
  const api = await getApi();
  return api.getText(`/orders/${orderId}/rider-trail/gpx`, undefined, true);
}
```

- [ ] **Step 5: Run the helper tests to verify they pass**

Run: `cd mobile && npx jest src/lib/__tests__/gpxFile.test.ts`
Expected: PASS.

- [ ] **Step 6: Write the failing UI tests**

In `mobile/src/features/orders/__tests__/OrderDetailScreen.test.tsx`:
- Extend the `jest.mock('../../../lib/apiClient', …)` factory with `fetchOrderRiderTrail: jest.fn()`, `downloadOrderRiderTrailGpx: jest.fn()`.
- Import both and `saveAndShareGpx` from `../../../lib/gpxFile`; add `jest.mock('../../../lib/gpxFile', () => ({ saveAndShareGpx: jest.fn().mockResolvedValue(undefined) }))`.
- Tests:
  - `hides Download GPX when the order has no rider`: `renderOrder({ status: 'delivered' })` (base order `rider: null`); mock `fetchOrderRiderTrail` resolved `{ points: [], ... }`; assert `screen.queryByText('Download GPX')` is null.
  - `hides Download GPX when the rider has no recorded points`: `renderOrder({ rider: { id: 9 }, status: 'delivered' })`; mock trail `{ points: [] }`; assert hidden.
  - `shows Download GPX for a delivered order with trail points`: rider set, trail `{ points: [{ latitude: -29.85, longitude: 31.02, recorded_at: '2026-11-17T10:00:00Z' }] }`; assert `await screen.findByText('Download GPX')` is truthy.
  - `downloads, saves and shares the GPX on press`: as above, then `fireEvent.press(screen.getByText('Download GPX'))`; assert `downloadOrderRiderTrailGpx(42)` and `saveAndShareGpx('<gpx/>', 'order-42-trail.gpx')` were called (mock download resolved `'<gpx/>'`).
  - `shows a toast when the download fails`: mock `downloadOrderRiderTrailGpx` rejected; press; assert a toast/error text is shown (use the existing `useToast` mock pattern in this suite) and `saveAndShareGpx` not called.

- [ ] **Step 7: Run the UI tests to verify they fail, then implement the button**

Run: `cd mobile && npx jest src/features/orders/__tests__/OrderDetailScreen.test.tsx`
Expected: FAIL — button not found.

Implement in `OrderDetailScreen.tsx`:
- Import `Platform` from `react-native`; import `fetchOrderRiderTrail, downloadOrderRiderTrailGpx` from `../../lib/apiClient`; import `saveAndShareGpx` from `../../lib/gpxFile`; import `queryKeys` (already imported) and use `queryKeys.orderRiderTrail(orderId)`.
- Add `orderRiderTrail: (id: number | string) => ['order', id, 'rider-trail'] as const` to `mobile/src/lib/queryKeys.ts`.
- Add a query: `const { data: trail } = useQuery({ queryKey: queryKeys.orderRiderTrail(orderId), queryFn: () => fetchOrderRiderTrail(orderId), enabled: order?.rider != null });`
- Compute `const canDownloadGpx = Platform.OS !== 'web' && order?.rider != null && (trail?.points?.length ?? 0) > 0;`
- Add `onDownloadGpx` async handler: call `downloadOrderRiderTrailGpx(orderId)`, then `saveAndShareGpx(xml, 'order-'+orderId+'-trail.gpx')`, then `toast.show('Trail saved as GPX', { tone: 'success' })`; on error `toast.show('Could not download trail')`. Use the existing `toast` from `useToast()` already in this file.
- Render a `TactilePressable` labelled `Download GPX` (with `accessibilityLabel="Download GPX"`) in the order detail actions area when `canDownloadGpx` is true.

- [ ] **Step 8: Run UI tests to verify they pass**

Run: `cd mobile && npx jest src/features/orders/__tests__/OrderDetailScreen.test.tsx`
Expected: PASS.

- [ ] **Step 9: Typecheck and full mobile suite**

Run: `cd mobile && npx tsc --noEmit && npm test`
Expected: zero TypeScript errors; all mobile tests pass (existing count + new).

- [ ] **Step 10: Commit**

```bash
git add mobile/package.json mobile/package-lock.json mobile/src/lib/gpxFile.ts mobile/src/lib/__tests__/gpxFile.test.ts mobile/src/lib/apiClient.ts mobile/src/lib/queryKeys.ts mobile/src/features/orders/OrderDetailScreen.tsx mobile/src/features/orders/__tests__/OrderDetailScreen.test.tsx
git commit -m "feat(mobile): add Download GPX action to order detail"
```

---

### Final verification (not a task)

Run the full gate set and confirm every marker is `verification passed`:
```
node scripts/verify-gate.mjs mobile-typecheck
node scripts/verify-gate.mjs frontend-typecheck
node scripts/verify-gate.mjs backend-tests
node scripts/verify-gate.mjs frontend-tests
node scripts/verify-gate.mjs mobile-tests
```
Update `GATES.md` / `docs/routing-valhalla.md` only if a gate's evidence count changed; do not weaken any gate.
