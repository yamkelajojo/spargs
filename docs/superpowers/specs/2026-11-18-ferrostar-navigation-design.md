# Ferrostar Navigation Design

**Date:** 2026-11-18
**Status:** Draft — awaiting human approval
**Chosen approach:** A — full turn-by-turn navigation in the rider flow, using Ferrostar's bundled MapLibre UI and a backend Valhalla passthrough.

## Intent and why

The app already computes real road routes and map-matched rider trails with a local Valhalla instance, but the rider only ever sees a static polyline. This feature gives the rider actual turn-by-turn guidance — maneuver instructions, distance-to-turn, trip progress, voice — while an order is `out_for_delivery`. Ferrostar is the chosen engine because it is open-source, has a first-class React Native SDK, and ships a Valhalla routing adapter that matches the engine we already run. This is the second phase of the roadmap set after GPX Trail Export; RustGIS tooling follows; web maps remain on hold.

## Goals

- Rider can start turn-by-turn navigation from `RiderOrderDetail` for an `out_for_delivery` order and get a full-screen navigation experience.
- Navigation uses the local Valhalla through a backend passthrough — the phone never addresses `127.0.0.1:8002` directly.
- Maneuver instructions, remaining distance/time, and route-deviation handling come from Ferrostar, not from reimplemented logic.
- Voice guidance with a mute control.
- The existing rider-location upload keeps running throughout navigation.
- All existing gates stay green; the feature is testable without a running Valhalla or a device.

## Non-goals

- Navigation for customers (order tracking stays as-is).
- Background / screen-off navigation (foreground service). Upstream's example does not implement it either.
- iOS build on this machine (Windows; iOS needs macOS). iOS configuration is left in place for a later EAS/macOS build but is not built or verified here.
- Offline maps, custom map styles beyond the default, or a second routing engine.
- Publishing the Ferrostar packages to our own registry.

## Anti-goals (what makes this a failure even if it "works")

- A fabricated or straight-line "navigation" path. Routes must come from Valhalla.
- Calling public OSRM or a third-party routing API.
- Running in Expo Go (Ferrostar needs native modules) with no documented dev-build path.
- Forking or reimplementing Ferrostar's navigation state machine.

## Constraints

- Mobile: Expo SDK 58, React Native 0.88.1, React 19.3.0. Managed Expo today — no `ios/`/`android/` directories.
- Ferrostar RN SDK v0.59.0 is **not published to any npm registry** (verified: 404 on npmjs.org for all three `@stadiamaps/ferrostar-*-react-native` packages; no GitHub Packages, no release tarballs). It must be built from the local source at `C:\Users\Acer\.opensrc\repos\github.com\stadiamaps\ferrostar\main\react-native`.
- Upstream tests the SDK on Expo SDK 55 / RN 0.83.10. RN 0.88.1 is newer; generated TurboModule C++ may need regeneration. This is the primary technical risk and is why the SDK build is its own first milestone.
- Build prerequisites present: Windows, Rust 1.95.0, bun 1.4.0, JDK 21, Android SDK 34 + emulator image. Missing and to install as needed: Android NDK, Rust Android targets (`rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`), Android cmdline-tools. Upstream ships a Windows build script (`react-native/scripts/build-android.ps1`), so Android builds from Windows are supported.
- Backend: Laravel 11 / PHP 8.2. Outbound HTTP uses `Http` facade. Routing endpoints today are public with `throttle:30,1`.
- Local Valhalla container was stopped at design time; it must be relaunched per `docs/routing-valhalla.md` before integration testing.
- Ferrostar's Valhalla adapter POSTs `format: "osrm"` JSON to `/route`. Our existing Valhalla tests only cover the native `trip` shape, so new OSRM-format fixtures are needed.

## Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| **A** | Bundled Ferrostar `NavigationMap` (MapLibre) + backend proxy + full rider flow + voice | Adds a second map library and a keyless style URL; needs a backend passthrough. In exchange we get a complete, purpose-built nav UI (instructions banner, trip progress, puck, deviation) with minimal custom code. | **Picked** |
| B | Ferrostar core only; keep `react-native-maps` and build our own nav UI from state hooks | One map library, brand-consistent, but we implement the banner, progress, puck and camera ourselves — more code and more subtle bugs. | Rejected |
| C | Throwaway simulated-location spike in RouteExplorer | Fastest way to prove the SDK builds, but ships no rider-facing feature; keeping it would be a new request. | Rejected as the deliverable; its de-risking role is folded into Milestone 0 below |

The human picked A.

## Design

### Milestone 0 — build the Ferrostar RN SDK from source (de-risk first)

- Work in the local Ferrostar checkout; do not modify the repo's tracked files unless a build fix is required and documented.
- Install the missing toolchain pieces, then run upstream's `bun run build:android` (Windows script) to generate the uniffi bindings, Rust static libraries, C++ codegen, and Android sources.
- `npm pack` the three workspace packages (`uniffi`, `core`, `maplibreui`) into local tarballs and commit them to a repo-local `vendor/ferrostar/` directory (or install via `file:` paths — see Open decision 1). This makes the app reproducible without the `.opensrc` checkout.
- Smoke check: a throwaway screen with `SimulatedLocationProvider` and a faked route rendered inside `FerrostarProvider` + `CameraProvider` on the Android emulator. This is a throwaway verification, not a shipped feature.
- If the build cannot be made to work on RN 0.88 / Expo 58, stop and report — do not silently substitute a hand-rolled navigator.

### Backend — public Valhalla passthrough

- New `POST /api/routing/navigation-route` in `routes/api.php` beside the existing public routing routes, with `throttle:30,1`.
- New controller method on `RoutingController` (or a small dedicated controller): read the request body, validate that it is a JSON object, POST it unchanged to `rtrim(config('routing.valhalla_base_url'), '/').'/route'` with `Content-Type: application/json`, `Http::timeout(8)->connectTimeout(2)`, and return Valhalla's body with its status code.
- Errors: upstream non-2xx is returned to the client with its status (so Ferrostar sees a failed route request); connection failures return `502` with a JSON error. `report($e)` on unexpected exceptions. No caching — navigation routes are point-to-point.
- Tests: feature tests with `Http::fake()` returning an **OSRM-format** Valhalla body (`code: "Ok"`, `routes[0].geometry`, `legs[].steps[]`, `distance`, `duration`, `waypoints[]`), asserting the body is forwarded verbatim, the upstream URL is `.../route`, validation rejects malformed input, and upstream failure maps to 502. Existing routing tests untouched.

### Mobile — navigation screen

- Dependencies added with `npx expo install`: `expo-speech`, `expo-dev-client`, `expo-build-properties`, `@maplibre/maplibre-react-native`. Ferrostar packages installed from the local tarballs built in Milestone 0.
- `app.json` gains the `@maplibre/maplibre-react-native` plugin and the dev-client/build-properties config needed for Android cleartext traffic to `http://<host>:8000/api`. No Ferrostar config plugin exists (autolinking only).
- `FerrostarProvider` + `CameraProvider` wrap **the `RiderNavigation` screen subtree** (a small wrapper component registered as the screen). `useFerrostar()` therefore lives inside that screen; `RiderOrderDetailScreen` never touches the core. Config mirrors upstream's example: `WaypointWithinRange(100)`, `stepAdvanceDistanceEntryAndExit(30,5,32)`, `arrivalStepAdvanceCondition(10,32)`, `RouteDeviationTracking.StaticThreshold({minimumHorizontalAccuracy:15,maxAcceptableDeviation:50})`, `CourseFiltering.SnapToRoute`.
- Route provider: `WellKnownRouteProvider.Valhalla.new({ endpointUrl: <api base>/routing/navigation-route, profile: 'auto', optionsJson: undefined })` wrapped with `withJsonOptions`. Ferrostar's adapter POSTs `format: "osrm"` to that URL; the backend forwards it to Valhalla.
- `mapStyle`: `process.env.EXPO_PUBLIC_NAV_MAP_STYLE ?? 'https://tiles.openfreemap.org/styles/liberty'` (verified keyless, HTTP 200). `NavigationMap` auto-renders `NavigationOverlay` (instructions banner + trip progress), so no custom banner is needed.
- Voice: inline `SpeechEngine` using `expo-speech`'s `speak`/`stop`, with a mute toggle in the nav UI (default: on).
- Location: a dedicated `ManualLocationProvider` fed by an `expo-location` watch subscription (`Accuracy.High`, distance interval ~5 m) on the nav screen. `UserLocation` objects are built from `coords` with `timestamp: new Date(...)`, cast to the generated binding type as upstream does. The subscription stops and `stopNavigation()` runs on unmount.
- The existing `useRiderLocationUpdates()` hook is lifted from `RiderHomeScreen` into a `RiderLocationGate` component rendered once beside the rider stack in `RootNavigator.tsx`, so the 30-second upload continues while navigating and also works for riders entering via the notification deep link (which bypasses `RiderHome`). It is mounted exactly once — native stack keeps previous screens mounted, so leaving it in `RiderHome` would be fine for the normal flow but would miss the notification path.
- Navigation lifecycle: `RiderOrderDetailScreen` gains a "Start Navigation" button when `order.status === 'out_for_delivery'` and route coords exist; it only navigates with the order coordinates. The new `RiderNavigation` full-screen modal owns the core: on mount it takes one `getCurrentPositionAsync({Accuracy.High})` fix (with a short timeout), builds the initial `UserLocation`, calls `core.getRoutes(initialLocation, [delivery waypoint])` and `core.startNavigation(route)`; on permission-denied/no-fix/route failure it shows a toast and pops back rather than opening an empty map. This is a call I made — the builder check flagged that order detail has no rider GPS fix, so requesting it in the nav screen is the only correct source for the initial location. The screen shows `NavigationMap` plus "End Navigation" and "Mark Delivered" actions; both stop navigation and pop back, and "Mark Delivered" also calls the existing `markDelivered` mutation.
- Param list: `RiderNavigation: { orderId, storeName, storeLat?, storeLng?, deliveryLat?, deliveryLng? }` in `RootStackParamList`.
- UI uses existing tokens/components: `useTheme`, `textStyle`, `semanticSpacing`, `TactilePressable`, `useTopSafeArea`, `useToast`.

### Testing (calls made; the builder check flagged this as load-bearing)

- Mobile Jest gets manual mocks for `@stadiamaps/ferrostar-uniffi-react-native` (the generated binding), `@stadiamaps/ferrostar-core-react-native` (`useFerrostar`, `FerrostarProvider`, `ManualLocationProvider`), `@stadiamaps/ferrostar-maplibre-react-native` (`NavigationMap`), `@maplibre/maplibre-react-native`, and `expo-speech`, plus Jest `transformIgnorePatterns` entries for those scopes. Tests cover button gating on `RiderOrderDetail`, route-success/failure flow in `RiderNavigation`, and the End/Mark-Delivered actions. This means the gate suite actually says something about the feature; the alternative — leaving the nav screen uncovered — is rejected.
- The OSRM fixture is captured from the real Valhalla service once it is running (a `format=osrm` response including `routes[0].legs[].steps[]` with banner/voice instructions and annotations), not merely hand-written. It is used for the backend passthrough tests and, where practical, a mobile parser smoke test. A hand-written minimal fixture would prove the proxy but could mask an adapter-parse failure in production. This is a call I made because it changes the test strategy.

### What is left to the builder (decisions made during implementation, not here)

- Exact generated binding types/casts for `UserLocation` and `FerrostarCore` (they are uniffi-generated and gitignored upstream).
- Concrete NDK/cmdline-tools installation commands and the exact `build-android.ps1` invocation that works with the installed Rust targets.
- Whether local tarballs are committed or `file:` paths are used (see Open decision 1).
- iOS/EAS configuration is written but not built here.

## Decisions approved by the human

1. **Vendor the built Ferrostar packages as tarballs committed under `vendor/ferrostar/`.** A fresh clone can `npm install` without the `.opensrc` checkout. Cost accepted: a few MB of generated native binaries in git.
2. **Android is built and verified here; iOS is configured but explicitly unverified** until a macOS/EAS build is run later. Cost accepted: iOS may need adjustments on its first real build.

## Calls made in this design (not agreed with the human, correct if wrong)

- Public, throttled backend passthrough (consistent with our existing public routing endpoints; Ferrostar's `fetch` carries no auth header).
- Keyless OpenFreeMap Liberty style as the default, overridable by env var.
- Voice on by default with a mute control.
- Foreground-only navigation; no background service.
- "Start Navigation" only for `out_for_delivery` orders with coordinates.
- `expo-speech`, `expo-dev-client`, `expo-build-properties` chosen as the native-support packages.
