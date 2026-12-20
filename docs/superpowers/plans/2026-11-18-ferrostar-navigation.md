# Ferrostar Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give riders real turn-by-turn navigation during an active delivery, using Ferrostar's React Native SDK against our local Valhalla through a backend passthrough.

**Architecture:** Build the unpublished Ferrostar RN packages from the local `.opensrc` source and vendor them as tarballs; add a public backend POST passthrough to Valhalla; wire a full-screen `RiderNavigation` screen that owns `FerrostarProvider`, feeds `ManualLocationProvider` from `expo-location`, and renders `NavigationMap`. The rider-location upload is lifted into a single stack-level gate so it continues during navigation.

**Tech Stack:** Rust 1.95 / uniffi-bindgen-react-native / bun 1.4 (SDK build); Laravel 11 / PHP 8.2 (backend); Expo SDK 58 / RN 0.88.1 / React 19.3 / Jest (mobile).

**Spec:** `docs/superpowers/specs/2026-11-18-ferrostar-navigation-design.md`

## Global Constraints

- Expo SDK 58, RN 0.88.1, React 19.3.0. Mobile typecheck (`npx tsc --noEmit`) and full Jest suite (`npm test`) must stay green.
- Ferrostar RN SDK v0.59.0 is **not published**; all three packages are built from `C:\Users\Acer\.opensrc\repos\github.com\stadiamaps\ferrostar\main\react-native` and vendored as tarballs under `vendor/ferrostar/`. Do not substitute a hand-rolled navigator if the build fails — report BLOCKED.
- Human-approved: commit built tarballs to git; Android is built/verified here, iOS configured but unverified.
- Backend: Laravel 11 / PHP 8.2; outbound HTTP via `Http` facade; routing endpoints public with `throttle:30,1`. Never call public OSRM or a third-party router.
- Ferrostar's Valhalla adapter POSTs `format: "osrm"` JSON to `/route`; polyline precision 6. Backend forwards the body unchanged.
- Map style default `https://tiles.openfreemap.org/styles/liberty` (keyless, verified HTTP 200), overridable by `EXPO_PUBLIC_NAV_MAP_STYLE`.
- Voice on by default with a mute control; foreground-only navigation (no background service).
- "Start Navigation" only for `out_for_delivery` orders with numeric coordinates.
- Local Valhalla container was stopped at design time; relaunch per `docs/routing-valhalla.md` before live fixture capture/integration checks.

## Review Focus

| Input / condition | Expected behaviour | Owning task test |
|---|---|---|
| Ferrostar native build on RN 0.88 (newer than upstream's tested 0.83) | Build produces real native artifacts and the app boots in a dev build; never a fabricated fallback | Task 1 `verify-native-artifacts` + file assertions; Task 2 dev-build smoke checklist |
| Valhalla OSRM body passed through unchanged (incl. `format`, `bannerInstructions`, `voiceInstructions`) | Adapter can parse and navigate the result; proxy does not reshape or drop fields | Task 3 body-equality assertion against a real captured fixture |
| No GPS fix / route request fails when starting navigation | Toast + pop back, never an empty map or crash | Task 5 `getRoutes` failure + no-fix tests |
| Rider location upload during navigation, incl. notification-entered sessions | Upload continues; exactly one uploader mounted, no duplicates | Task 4 gate single-mount + navigation-present tests |
| Unmount / End Navigation / Mark Delivered | Location subscription and speech stop; navigation state cleared; no leaks | Task 5 teardown tests for all three exit paths |

---

### Task 1: Build and vendor the Ferrostar RN SDK from source

**Files:**
- Create: `scripts/build-ferrostar-android.ps1`
- Create: `vendor/ferrostar/ferrostar-uniffi-react-native-0.59.0.tgz`
- Create: `vendor/ferrostar/ferrostar-core-react-native-0.59.0.tgz`
- Create: `vendor/ferrostar/ferrostar-maplibre-react-native-0.59.0.tgz`
- Create: `vendor/ferrostar/README.md`

**Interfaces:**
- Consumes: upstream source at `C:\Users\Acer\.opensrc\repos\github.com\stadiamaps\ferrostar\main\react-native` (bun workspace with packages `uniffi`, `core`, `maplibreui`).
- Produces: three canonical tarball names above, consumed by Task 2 via `npm install <path>`. `vendor/ferrostar/README.md` records version `0.59.0`, source commit/date, and the exact rebuild command.

- [ ] **Step 1: Install the missing toolchain**
  - Install Android NDK into `C:\Users\Acer\AppData\Local\Android\Sdk\ndk` (via Android Studio SDK Manager or `sdkmanager`), and set `ANDROID_HOME`/`ANDROID_NDK_HOME` for the build shell.
  - Add Rust Android targets: `rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`.
  - Keep bun `1.4.0` (already installed) and JDK 21.
  - Verify `cargo --version`, `bun --version`, `javac -version`, NDK directory exists; record actual versions in `vendor/ferrostar/README.md`.

- [ ] **Step 2: Write `scripts/build-ferrostar-android.ps1`**
  - Upstream's `build:android:win32` points to a **missing** `react-native/scripts/build-android.ps1`; write our own PowerShell mirror of `react-native/scripts/build-android.sh`, run from the `react-native` workspace dir:
    1. `bun install`
    2. `bun run --filter @stadiamaps/ferrostar-uniffi-react-native ubrn:clean`
    3. `bun run --filter @stadiamaps/ferrostar-uniffi-react-native ubrn:android`
    4. `bun run --filter @stadiamaps/ferrostar-uniffi-react-native build`
    5. `bun run --filter @stadiamaps/ferrostar-uniffi-react-native codegen`
    6. `bun run --filter @stadiamaps/ferrostar-core-react-native build`
    7. `bun run --filter @stadiamaps/ferrostar-maplibre-react-native build`
  - Do NOT run the example prebuild step (we build our own app). Do not modify tracked upstream files; if a build fix is required, record it in `vendor/ferrostar/README.md`.
  - Script must fail fast (`$ErrorActionPreference = 'Stop'`) and echo each command before running.

- [ ] **Step 3: Run the build and verify native artifacts**
  - Run: `powershell -ExecutionPolicy Bypass -File scripts/build-ferrostar-android.ps1`
  - Assert these exist and are non-empty (use `Test-Path`/length checks): `react-native/uniffi/cpp/generated/ferrostar.cpp`, `react-native/uniffi/android/src/main/jniLibs/arm64-v8a/libferrostar.a` (and the other ABIs), `react-native/uniffi/lib/`, `react-native/uniffi/src/generated/`, `react-native/core/lib/`, `react-native/maplibreui/lib/`.
  - Run upstream's verifier if runnable: `node react-native/uniffi/scripts/verify-native-artifacts.mjs`.
  - Expected: all paths present, verifier clean. If the build fails for RN/Expo incompatibility, stop and report BLOCKED with the exact error — do not substitute another navigator.

- [ ] **Step 4: Pack the three packages into canonical tarballs**
  - Run `npm pack` inside each of `uniffi`, `core`, `maplibreui`.
  - Move/rename results into `vendor/ferrostar/` with the exact canonical names from the Interfaces block.
  - Assert each `.tgz` is non-empty; list contents with `tar -tf` and confirm the uniffi tarball contains `android/`, `cpp/`, `FerrostarRN.xcframework`, `*.podspec`, `src/generated/`, `lib/`.

- [ ] **Step 5: Write `vendor/ferrostar/README.md`**
  - Record: version `0.59.0`, upstream path and checkout date, toolchain versions, exact rebuild command, canonical tarball names, and the explicit note that iOS artifacts are not generated here (iOS config is added but unverified).

- [ ] **Step 6: Commit**

```bash
git add scripts/build-ferrostar-android.ps1 vendor/ferrostar
git commit -m "build: vendor Ferrostar RN SDK 0.59.0 from source"
```

---

### Task 2: Wire vendored packages and dev-build config into the mobile app

**Files:**
- Modify: `mobile/package.json`, `mobile/package-lock.json`
- Modify: `mobile/app.json`
- Create: `docs/ferrostar-setup.md`

**Interfaces:**
- Consumes: `vendor/ferrostar/*.tgz` (Task 1).
- Produces: installed dependencies; `@stadiamaps/ferrostar-core-react-native`, `@stadiamaps/ferrostar-maplibre-react-native`, `@stadiamaps/ferrostar-uniffi-react-native`, `@maplibre/maplibre-react-native`, `expo-speech`, `expo-dev-client`, `expo-build-properties`, `react-native-svg` importable from the app; a documented Android dev-build command.

- [ ] **Step 1: Install the vendored and native dependencies**
  - From repo root: `cd mobile && npm install ../vendor/ferrostar/ferrostar-uniffi-react-native-0.59.0.tgz ../vendor/ferrostar/ferrostar-core-react-native-0.59.0.tgz ../vendor/ferrostar/ferrostar-maplibre-react-native-0.59.0.tgz`
  - Then: `npx expo install expo-speech expo-dev-client expo-build-properties @maplibre/maplibre-react-native react-native-svg`
  - Expected: all appear in `package.json` dependencies; lockfile updated; `npm run check:sdk-pin` still passes.

- [ ] **Step 2: Add config plugins to `mobile/app.json`**
  - Add `"@maplibre/maplibre-react-native"` to `plugins`.
  - Add `["expo-build-properties", { "android": { "usesCleartextTraffic": true }, "ios": { "infoPlist": { "NSAppTransportSecurity": { "NSAllowsArbitraryLoads": false, "NSExceptionDomains": { "localhost": { "NSExceptionAllowsInsecureHTTPLoads": true } } } } } }]`.
  - Do not add a Ferrostar plugin (none exists; autolinking only). Keep the existing plugin entries.

- [ ] **Step 3: Verify the app still checks and builds**
  - Run `npx expo config --type public` (config parses), `npx tsc --noEmit`, `npm test`.
  - Expected: all pass with unchanged test counts (no new tests yet).
  - Run `npx expo-doctor` and record any warnings attributable to these packages.

- [ ] **Step 4: Write `docs/ferrostar-setup.md`**
  - Document: why the packages are vendored; the exact Android dev-build commands (`npx expo prebuild --platform android`, `npx expo run:android`); that Expo Go cannot be used; that iOS config is present but unverified on Windows; and a smoke checklist (app boots, dev client loads, no native module errors).

- [ ] **Step 5: Commit**

```bash
git add mobile/package.json mobile/package-lock.json mobile/app.json docs/ferrostar-setup.md
git commit -m "feat(mobile): wire vendored Ferrostar SDK and dev build config"
```

---

### Task 3: Backend Valhalla passthrough for Ferrostar

**Files:**
- Modify: `backend/app/Http/Controllers/Api/RoutingController.php`
- Modify: `backend/routes/api.php`
- Test: `backend/tests/Feature/RoutingEndpointTest.php`
- Create fixture: `backend/tests/Fixtures/valhalla-osrm-route.json`

**Interfaces:**
- Consumes: `config('routing.valhalla_base_url')` (already `http://127.0.0.1:8002` in `.env`).
- Produces: `POST /api/routing/navigation-route` — accepts a JSON object body, forwards it unchanged to `<valhalla_base_url>/route`, returns Valhalla's JSON body and status; `502` JSON error on connection failure; `422` on malformed body.

- [ ] **Step 1: Capture a real OSRM-format fixture**
  - Relaunch Valhalla per `docs/routing-valhalla.md` if port 8002 is dark.
  - POST to `http://127.0.0.1:8002/route` with `{"locations":[{"lat":-29.8587,"lon":31.0218},{"lat":-29.8600,"lon":31.0300}],"costing":"auto","format":"osrm","units":"kilometers","banner_instructions":true,"voice_instructions":true}` and save the response to `backend/tests/Fixtures/valhalla-osrm-route.json`.
  - Assert the fixture contains `code`, `routes[0].geometry`, `routes[0].legs[0].steps`, and that at least one step has `bannerInstructions` or `voiceInstructions`. If the response lacks instructions, add `"directions_options":{"units":"kilometers","language":"en-US"}` and recapture.

- [ ] **Step 2: Write failing feature tests**
  - Append to `backend/tests/Feature/RiderLocationTest.php`? No — append to `RoutingEndpointTest.php`:
    - `test_navigation_passthrough_forwards_body_verbatim_to_valhalla`: `Http::fake(['*/route' => Http::response($fixture, 200)])`; POST `/api/routing/navigation-route` with a body containing `format`, `costing`, `locations`, `banner_instructions`, `voice_instructions`, `options` marker; assert `200`, `assertExactJson($fixture)`, and `Http::assertSent(fn ($r) => str_ends_with($r->url(), '/route') && json_decode($r->body(), true) === $sentBody)`.
    - `test_navigation_passthrough_rejects_malformed_body`: POST a non-JSON/plain string body → `422`.
    - `test_navigation_passthrough_returns_502_when_valhalla_unavailable`: `Http::fake(['*/route' => fn () => throw new ConnectionException()])` → `502` with `assertJsonPath('error', ...)`.
  - Set `Config::set('routing.valhalla_base_url', 'http://valhalla.test')` in each test.

- [ ] **Step 3: Run tests to verify they fail**

Run: `cd backend && php artisan test tests/Feature/RoutingEndpointTest.php --filter=navigation_passthrough`
Expected: FAIL — 404 / method missing.

- [ ] **Step 4: Implement the endpoint**
  - `RoutingController::navigationRoute(Request $request): \Illuminate\Http\Response`: `$body = json_decode($request->getContent(), true)`; validate `is_array($body)` and required nested `locations` array with at least 2 entries (`$request->validate` on a decoded array or manual check returning `response()->json(['error' => ...], 422)`).
  - Forward with `Http::timeout(8)->connectTimeout(2)->withHeaders(['Content-Type' => 'application/json'])->post(rtrim(config('routing.valhalla_base_url'), '/').'/route', $body)`; on `ConnectionException`/`\Throwable` `report($e)` and return `502` JSON; otherwise return `response()->json($response->json(), $response->status())` so OSRM fields survive unchanged.
  - Route in `routes/api.php` beside the existing public routing routes: `Route::post('/routing/navigation-route', [RoutingController::class, 'navigationRoute'])->middleware('throttle:30,1');`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd backend && php artisan test tests/Feature/RoutingEndpointTest.php` then full `php artisan test`
Expected: PASS; original routing tests unchanged.

- [ ] **Step 6: Commit**

```bash
git add backend/app/Http/Controllers/Api/RoutingController.php backend/routes/api.php backend/tests/Feature/RoutingEndpointTest.php backend/tests/Fixtures/valhalla-osrm-route.json
git commit -m "feat(backend): add Valhalla navigation route passthrough"
```

---

### Task 4: Mobile nav wiring, test mocks, and single-mount location gate

**Files:**
- Create: `mobile/__mocks__/@stadiamaps/ferrostar-uniffi-react-native.js`
- Create: `mobile/__mocks__/@stadiamaps/ferrostar-core-react-native.js`
- Create: `mobile/__mocks__/@stadiamaps/ferrostar-maplibre-react-native.js`
- Create: `mobile/__mocks__/expo-speech.js`
- Modify: `mobile/package.json` (jest `transformIgnorePatterns`: add `@stadiamaps|@maplibre`)
- Modify: `mobile/src/navigation/types.ts`
- Modify: `mobile/src/navigation/RootNavigator.tsx`
- Create: `mobile/src/features/rider/RiderLocationGate.tsx`
- Modify: `mobile/src/features/rider/RiderHomeScreen.tsx` (remove `useRiderLocationUpdates()`)
- Modify: `mobile/src/features/rider/RiderOrderDetailScreen.tsx`
- Create (stub to be completed in Task 5): `mobile/src/features/rider/RiderNavigationScreen.tsx`
- Test: `mobile/src/features/rider/__tests__/RiderNavigationWiring.test.tsx`

**Interfaces:**
- Consumes: none from backend yet (the endpoint path string is just a constant here).
- Produces: `RiderNavigation` param `{ orderId: number; storeName: string; deliveryLat?: number; deliveryLng?: number }`; component `RiderLocationGate` (mounts `useRiderLocationUpdates()` exactly once); a stub `RiderNavigationScreen` that renders a placeholder and accepts the params.

- [ ] **Step 1: Write failing wiring tests**
  - `RiderOrderDetail` with `status: 'out_for_delivery'` + numeric delivery coords → a `Start Navigation` button is present; pressing it calls `navigation.navigate('RiderNavigation', expect.objectContaining({ orderId, deliveryLat, deliveryLng }))`.
  - Same order but no delivery coords → no button.
  - `RiderLocationGate` rendered inside the rider stack → `useRiderLocationUpdates` called exactly once; rendering it with the nav screen present still yields one call (guards against duplicate mounts).
  - Use the existing `TestWrapper`/QueryClient and the suite's Jest mock conventions.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd mobile && npx jest src/features/rider/__tests__/RiderNavigationWiring.test.tsx`
Expected: FAIL — button/mocks missing.

- [ ] **Step 3: Implement the mocks and wiring**
  - Add the three manual mock files under `mobile/__mocks__/@stadiamaps/` exporting jest.fn stubs for every name Task 5 imports: uniffi (`WellKnownRouteProvider`, `WaypointAdvanceMode`, `WaypointKind`, `RouteDeviationTracking`, `CourseFiltering`, `stepAdvanceDistanceEntryAndExit`, `stepAdvanceDistanceToEndOfStep`), core (`FerrostarProvider`, `CameraProvider`, `useFerrostar`, `ManualLocationProvider`, `withJsonOptions`), maplibreui (`NavigationMap`). Also add `mobile/__mocks__/expo-speech.js` with `speak`/`stop` jest.fn stubs. Manual mocks for node modules are picked up automatically; tests may also call `jest.mock` explicitly.
  - Add `@stadiamaps|@maplibre` to `transformIgnorePatterns`.
  - Add `RiderNavigation` to `RootStackParamList` and register `<Stack.Screen name="RiderNavigation" component={RiderNavigationScreen} options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />` in the rider branch of `RootNavigator.tsx`.
  - Create `RiderLocationGate` calling `useRiderLocationUpdates()` and returning `null`; render it once inside the rider branch (sibling to the stack, not inside a screen). Remove the hook call from `RiderHomeScreen`.
  - In `RiderOrderDetailScreen`, gate a `TactilePressable` labelled `Start Navigation` on `order.status === 'out_for_delivery' && delivery coords are numeric`; on press, `navigation.navigate('RiderNavigation', { orderId, storeName, deliveryLat, deliveryLng })` using `toLatLng` from `lib/numbers`.
  - Stub `RiderNavigationScreen` with `export function RiderNavigationScreen()` rendering a `View` with `testID="rider-navigation-stub"`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd mobile && npx jest src/features/rider/__tests__/RiderNavigationWiring.test.tsx && npx tsc --noEmit && npm test`
Expected: PASS; full suite green.

- [ ] **Step 5: Commit**

```bash
git add mobile/__mocks__ mobile/package.json mobile/src/navigation mobile/src/features/rider
git commit -m "feat(mobile): wire rider navigation screen and single location gate"
```

---

### Task 5: Implement the RiderNavigation screen

**Files:**
- Modify: `mobile/src/features/rider/RiderNavigationScreen.tsx` (replace stub)
- Create: `mobile/src/lib/ferrostar.ts`
- Test: `mobile/src/features/rider/__tests__/RiderNavigationScreen.test.tsx`

**Interfaces:**
- Consumes: `RiderNavigation` params (Task 4); mocks (Task 4); `POST /api/routing/navigation-route` (Task 3); `markDelivered(orderId)` (existing `apiClient`); `getApiBaseUrl()` (existing); `useToast`, `ScreenHeader`/`useTopSafeArea`, `TactilePressable`, theme tokens (existing).
- Produces: `makeNavigationConfig()` (Ferrostar `NavigationControllerConfig`), `makeRouteProvider(apiBaseUrl: string)` (Ferrostar route provider pointing at `<apiBase>/routing/navigation-route`), `buildUserLocation(position: LocationObject)` (UserLocation-shaped object) in `mobile/src/lib/ferrostar.ts`.

- [ ] **Step 1: Write failing screen tests**
  - On mount with a mocked GPS fix: `getRoutes` called with an initial location whose lat/lng match the fix, and a single delivery waypoint; then `startNavigation(route)` called with the first route.
  - On `getRoutes` rejection: `useToast().show` called with an error message and `navigation.goBack()` called; `startNavigation` not called.
  - On no GPS fix / permission denied: same toast + goBack; `getRoutes` not called.
  - Press "End Navigation": `core.stopNavigation()` called, location watcher removed, `navigation.goBack()` called.
  - Press "Mark Delivered": `markDelivered(orderId)` called, `core.stopNavigation()` called, watcher removed, `navigation.goBack()` called.
  - Press mute toggle: `Speech.speak` called with `{ volume: 0 }` after muting (mock `expo-speech`).

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd mobile && npx jest src/features/rider/__tests__/RiderNavigationScreen.test.tsx`
Expected: FAIL — stub has no behaviour.

- [ ] **Step 3: Implement `mobile/src/lib/ferrostar.ts`**
  - `makeNavigationConfig()` returns exactly: `waypointAdvance: new WaypointAdvanceMode.WaypointWithinRange(100.0)`, `stepAdvanceCondition: stepAdvanceDistanceEntryAndExit(30, 5, 32)`, `arrivalStepAdvanceCondition: stepAdvanceDistanceToEndOfStep(10, 32)`, `routeDeviationTracking: new RouteDeviationTracking.StaticThreshold({ minimumHorizontalAccuracy: 15, maxAcceptableDeviation: 50 })`, `snappedLocationCourseFiltering: CourseFiltering.SnapToRoute`.
  - `makeRouteProvider(apiBaseUrl: string)` returns `{ kind: 'adapter' as const, provider: withJsonOptions(WellKnownRouteProvider.Valhalla.new({ endpointUrl: `${apiBaseUrl}/routing/navigation-route`, profile: 'auto', optionsJson: undefined })) }`.
  - `buildUserLocation(position)` returns `{ coordinates: { lat, lng }, horizontalAccuracy: accuracy ?? 0, courseOverGround: undefined, speed: undefined, timestamp: new Date(position.timestamp) } as unknown as UserLocation`.

- [ ] **Step 4: Implement `RiderNavigationScreen.tsx`**
  - A wrapper default export renders `<FerrostarProvider config={config} locationProvider={provider} routeProvider={routeProvider} speechEngine={speechEngine}><CameraProvider><RiderNavigationInner {...params} /></CameraProvider></FerrostarProvider>`; create provider/config/provider/speech objects with `useMemo` so they stay stable.
  - `speechEngine`: `{ speak: (text, isMuted) => Speech.speak(text, { volume: isMuted ? 0 : 1 }), stop: () => Speech.stop() }`; keep a local `muted` state and pass it through a ref the engine reads.
  - `RiderNavigationInner` uses `useFerrostar()`, `useToast()`, `useNavigation()`, and `useRoute()`. On mount: `Location.getForegroundPermissionsAsync()` then `getCurrentPositionAsync({ accuracy: Location.Accuracy.High })` with a short timeout; on failure toast + goBack. On success: `provider.updateLocation(buildUserLocation(fix))`, `core.getRoutes(initialLocation, [{ coordinate: { lat: deliveryLat, lng: deliveryLng }, kind: WaypointKind.Break }])`, then `core.startNavigation(routes[0])`; on any throw toast + goBack.
  - Start a `Location.watchPositionAsync({ accuracy: High, distanceInterval: 5 }, pos => provider.updateLocation(buildUserLocation(pos)))` after navigation starts; remove the subscription in the effect cleanup, and call `core.stopNavigation()` on unmount only if it was started.
  - Render `<NavigationMap style={{flex:1}} mapStyle={process.env.EXPO_PUBLIC_NAV_MAP_STYLE ?? 'https://tiles.openfreemap.org/styles/liberty'} onStopNavigation={endNavigation} />` plus a `ScreenHeader`-style top bar with a mute `TactilePressable` and bottom `TactilePressable`s "End Navigation" and "Mark Delivered" using theme tokens.
  - `endNavigation`: stop watcher, `core.stopNavigation()`, `goBack()`. `markDelivered`: `await markDelivered(orderId)` then `endNavigation()`; on error toast and stay.

- [ ] **Step 5: Run tests and full checks**
  - Run: `cd mobile && npx jest src/features/rider/__tests__/RiderNavigationScreen.test.tsx`
  - Then: `npx tsc --noEmit && npm test`
  - Expected: all pass; full suite green.

- [ ] **Step 6: Commit**

```bash
git add mobile/src/lib/ferrostar.ts mobile/src/features/rider/RiderNavigationScreen.tsx mobile/src/features/rider/__tests__/RiderNavigationScreen.test.tsx
git commit -m "feat(mobile): implement Ferrostar turn-by-turn navigation screen"
```

---

### Task 6: Integration smoke and documentation

**Files:**
- Modify: `docs/ferrostar-setup.md`
- Modify: `GATES.md` (add evidence lines only if counts change; do not weaken gates)

**Interfaces:**
- Consumes: all prior tasks.

- [ ] **Step 1: Relaunch Valhalla and run the live smoke path**
  - Relaunch the container per `docs/routing-valhalla.md`; run `node scripts/verify-gate.mjs valhalla-service` and all five standard gates.
  - Expected: every gate prints `verification passed`.

- [ ] **Step 2: Document the verified smoke path**
  - In `docs/ferrostar-setup.md`, record the exact commands used, the emulator/API base URL used (`10.0.2.2` for Android), and a rider walkthrough: toggle online → claim → start delivery → Start Navigation → confirm instructions banner and voice → End Navigation / Mark Delivered. Note explicitly which steps were verified on the emulator and which (iOS) were not.

- [ ] **Step 3: Commit**

```bash
git add docs/ferrostar-setup.md GATES.md
git commit -m "docs: record Ferrostar navigation smoke path and gate results"
```

---

### Final verification (not a task)

Run all six gates and confirm `verification passed` for each:
```
node scripts/verify-gate.mjs mobile-typecheck
node scripts/verify-gate.mjs frontend-typecheck
node scripts/verify-gate.mjs backend-tests
node scripts/verify-gate.mjs frontend-tests
node scripts/verify-gate.mjs mobile-tests
node scripts/verify-gate.mjs valhalla-service
```
