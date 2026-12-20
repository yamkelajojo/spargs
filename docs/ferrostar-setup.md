# Ferrostar navigation — mobile dev-build setup

This document covers the dependency and native-build configuration that makes the
Ferrostar React Native SDK usable in the Expo app. Feature code lives in
`mobile/src/features/rider/` and `mobile/src/lib/ferrostar.ts`; see
`docs/superpowers/plans/2026-11-18-ferrostar-navigation.md` for the implementation
plan.

## Why the packages are vendored

Ferrostar's RN packages at `0.59.0` are **not published to any npm registry** —
the public registry returns 404 for `@stadiamaps/ferrostar-*`. They are therefore
built from the local upstream checkout and committed as tarballs under
`vendor/ferrostar/` (see `vendor/ferrostar/README.md` for provenance, toolchain,
rebuild command and verification). The app installs them by relative file path:

| Package in `mobile/package.json` | Installed from |
| --- | --- |
| `@stadiamaps/ferrostar-uniffi-react-native` | `file:../vendor/ferrostar/ferrostar-uniffi-react-native-0.59.0.tgz` |
| `@stadiamaps/ferrostar-core-react-native` | `file:../vendor/ferrostar/ferrostar-core-react-native-0.59.0.tgz` |
| `@stadiamaps/ferrostar-maplibre-react-native` | `file:../vendor/ferrostar/ferrostar-maplibre-react-native-0.59.0.tgz` |

Because these are `file:` dependencies, **the three `.tgz` files must be present
at those paths before `npm install` in `mobile/`**. They are committed to git,
so a fresh checkout works. Do not try to replace them with registry versions or
with a hand-rolled navigator — the native code is real, built from Ferrostar
source (218 verified UniFFI symbols across four Android ABIs).

The Ferrostar packages declare `*` cross-dependencies on each other. Installing
all three tarballs in a single `npm install` command lets npm resolve those from
the local tree; installing them one at a time would trigger a registry lookup
and a 404. Use the command below verbatim when re-installing.

## Installed dependency versions

Installed with `npm install <three tarballs>` followed by
`npx expo install expo-speech expo-dev-client expo-build-properties @maplibre/maplibre-react-native react-native-svg`
(as required, Expo packages were resolved by `expo install`, not by hand-editing
version numbers):

| Package | Version | Notes |
| --- | --- | --- |
| `@stadiamaps/ferrostar-uniffi-react-native` | 0.59.0 | vendored tarball |
| `@stadiamaps/ferrostar-core-react-native` | 0.59.0 | vendored tarball |
| `@stadiamaps/ferrostar-maplibre-react-native` | 0.59.0 | vendored tarball |
| `@maplibre/maplibre-react-native` | ^11.5.1 | SDK 58 compatible, chosen by `expo install` |
| `react-native-svg` | 15.16.0 | already pinned at the SDK 58 compatible version; unchanged |
| `expo-speech` | ~58.0.4 | |
| `expo-dev-client` | ~58.0.21 | required for a custom dev build |
| `expo-build-properties` | ~58.0.12 | config plugin (below) |

No peer/SDK conflicts were reported. Expo SDK 58 / RN 0.88.1 / React 19.3.0
remain pinned and `npm run check:sdk-pin` still passes. The Node v24 engine
warning against Expo's `<23` requirement is pre-existing and non-blocking.

## `app.json` config plugins

Existing entries (`expo-font`, `expo-image`, `expo-secure-store`,
`expo-status-bar`) are preserved. `expo install` auto-added the two new plugin
entries; `expo-build-properties` was then given its explicit configuration:

- `@maplibre/maplibre-react-native` — native MapLibre setup.
- `expo-build-properties` with `android.usesCleartextTraffic: true` so the app
  can reach the local backend/Valhalla over plain HTTP from a device or
  emulator, and with an iOS ATS exception for `localhost` while keeping
  `NSAllowsArbitraryLoads: false`.

There is **no Ferrostar config plugin** — the SDK is linked by React Native
autolinking only. `npx expo config --type public` parses the config cleanly.

## Android dev build (required — Expo Go will not work)

These packages contain native code, so **Expo Go cannot be used**. You must
build a custom dev client. From `mobile/`:

```bash
# 1. Generate the native android/ project by running the config plugins.
npx expo prebuild --platform android

# 2. Build and launch on a connected device or running emulator.
npx expo run:android
```

`expo run:android` also runs prebuild automatically when `android/` is absent,
but running the explicit prebuild step first makes plugin application visible
and reproducible. Re-run prebuild after changing `app.json` plugins or native
dependencies (use `--clear` to discard an existing generated `android/` dir).

Android is the verified platform for this SDK on this machine: the vendored
tarballs contain real Android native artifacts for all four ABIs.

## iOS status

The iOS config is present (`ios.bundleIdentifier`, the MapLibre plugin and the
`expo-build-properties` ATS exception), but **iOS is unverified on Windows**.
The vendored uniffi tarball only carries an upstream placeholder
`FerrostarRN.xcframework` (no built binary) because `ubrn:ios` requires Xcode.
Building/shipping an iOS target needs a macOS machine with Xcode to generate a
real xcframework and run the iOS dev build. Do not assume iOS works from the
Android verification.

## Smoke checklist (custom dev client)

After a dev build, confirm:

- [ ] The app boots on the device/emulator (no native module errors at startup).
- [ ] The custom dev client loads the JS bundle (Expo Go is not in use).
- [ ] The rider rider-home/order screens render and the app can toggle online.
- [ ] `Start Navigation` is available for an `out_for_delivery` order with
      numeric coordinates and opens the navigation screen without a redbox.
- [ ] The map renders from the configured style
      (`EXPO_PUBLIC_NAV_MAP_STYLE` or `https://tiles.openfreemap.org/styles/liberty`).
- [ ] No missing-native-module / autolinking errors for Ferrostar, MapLibre or
      `react-native-svg` in the dev-client logs.

## Live integration smoke path (Task 6, 2026-11-18)

This section records the live Valhalla smoke that was actually run on this
machine. It is intentionally explicit about what did and did not execute — no
device run is claimed that did not happen.

### What was verified here

- [x] **Docker daemon recovery.** At the start of Task 6 the CLI was hung
      (`docker ps` / `docker info` timed out even with a 60 s timeout) while the
      Docker Desktop processes were alive. Recovered by stopping the Docker
      Desktop processes, `wsl --shutdown`, relaunching the Docker Desktop
      executable, waiting for the daemon, then
      `docker start valhalla-service`. The container came up bound to
      `0.0.0.0:8002->8002/tcp`.
      The `tile extract could not be loaded` / `traffic.tar No such file`
      messages in `docker logs valhalla-service` are the documented benign
      warnings (tiles are loaded from inside the container; the tar/traffic DBs
      are disabled — see `docs/routing-valhalla.md`).
- [x] **All six gates pass.** Each command below printed
      `<gate> verification passed` (the trailing `[DEP0190] DeprecationWarning`
      lines from Node are pre-existing and non-fatal):

      | Gate | Result |
      | --- | --- |
      | `node scripts/verify-gate.mjs mobile-typecheck` | `mobile-typecheck verification passed` |
      | `node scripts/verify-gate.mjs frontend-typecheck` | `frontend-typecheck verification passed` |
      | `node scripts/verify-gate.mjs backend-tests` | `backend-tests verification passed` |
      | `node scripts/verify-gate.mjs frontend-tests` | `frontend-tests verification passed` |
      | `node scripts/verify-gate.mjs mobile-tests` | `mobile-tests verification passed` |
      | `node scripts/verify-gate.mjs valhalla-service` | `valhalla-service verification passed` |

- [x] **Observed test counts** (from the underlying suites, not the gate
      markers): backend `Tests: 507 passed (1713 assertions)`;
      mobile `Test Suites: 79 passed / 79 total`,
      `Tests: 3 skipped, 732 passed, 735 total`;
      frontend `Test Files 69 passed`, `Tests 627 passed`. These are the numbers
      now recorded in `GATES.md` and `docs/routing-valhalla.md`.
- [x] **Real road routing, not a straight-line fallback.** The `valhalla-service`
      gate POSTs a `/route` and a `/trace_route` to `http://127.0.0.1:8002` and
      asserts a polyline shape plus non-zero length/time. This proves the
      backend passthrough at `<apiBaseUrl>/routing/navigation-route` is backed by
      the live Durban Valhalla graph for the seed coordinates
      (-29.8587, 31.0218), which is what Ferrostar's Valhalla route adapter in
      `mobile/src/lib/ferrostar.ts` consumes.

### What was NOT verified here

- [ ] **No Android emulator or physical-device run was performed.** This host
      has no Android SDK: `adb` is not on `PATH` and `ANDROID_HOME` /
      `ANDROID_SDK_ROOT` are unset, so a custom dev client could not be built,
      installed or launched here. There is no emulator screenshot, logcat
      capture or native-module smoke for this task. Every rider-walkthrough step
      below is the **documented path to verify on a device**, not a claim that
      it was executed.
- [ ] **iOS: entirely unverified.** Windows host, no Xcode; the vendored uniffi
      tarball only carries the upstream placeholder `FerrostarRN.xcframework`
      (see "iOS status" above). None of the walkthrough steps were run on iOS.

### Emulator / API base URL

The Android emulator reaches the host's Laravel server at
**`http://10.0.2.2:8000/api`** — `10.0.2.2` is Android's special alias for the
host loopback and is the Android platform default in
`mobile/src/lib/apiClient.ts` (`DEFAULT_API_URL`). The backend then reaches
Valhalla on the host at `http://127.0.0.1:8002` (from `backend/.env`):

```
Android emulator --http://10.0.2.2:8000/api--> Laravel (php artisan serve, host :8000)
                 --/routing/navigation-route-->  Valhalla (127.0.0.1:8002, container)
```

On a physical device `10.0.2.2` is meaningless: set the base URL in the app
(stored preference via `setApiBaseUrl`), use `EXPO_PUBLIC_API_URL`, or let
Metro-host auto-detection pick the dev machine's LAN IP. The iOS Simulator uses
`http://localhost:8000/api`. Always start the backend with
`ROUTING_PROVIDER=valhalla` after the Valhalla container is up (see
`docs/routing-valhalla.md`).

### Exact commands used for the smoke

```bash
# repo root — recover Docker and relaunch Valhalla
# (stop Docker Desktop processes; wsl --shutdown; relaunch Docker Desktop.exe)
docker start valhalla-service
docker ps --filter name=valhalla-service   # Up ... 0.0.0.0:8002->8002/tcp
docker logs --tail 20 valhalla-service      # benign tar/traffic warnings only

# gates (all printed "<gate> verification passed")
node scripts/verify-gate.mjs valhalla-service
node scripts/verify-gate.mjs mobile-typecheck
node scripts/verify-gate.mjs frontend-typecheck
node scripts/verify-gate.mjs backend-tests
node scripts/verify-gate.mjs frontend-tests
node scripts/verify-gate.mjs mobile-tests

# count capture (from the suites, not the gate markers)
(cd backend && php artisan test)   # 507 passed (1713 assertions)
(cd mobile && npm test)            # 3 skipped, 732 passed, 735 total
(cd frontend && npm test)          # 627 passed
```

### Rider walkthrough (to run on a built Android dev client)

Build and launch per "Android dev build" above, then sign in as a rider:

1. **Toggle online** — on Rider Home tap **Go online**; the badge switches to
   **Available** and available orders begin polling. (Button label flips to
   **Go offline** while online.)
2. **Claim** — in **Available orders** tap **Claim** on a seeded order; it moves
   into **Active deliveries**.
3. **Start delivery** — open the claimed order, tap **Mark items bought**
   (select items), then the **Out for delivery** button (toast: "Start trip").
   The order status becomes `out_for_delivery`.
4. **Start Navigation** — once the status is `out_for_delivery` and the order has
   numeric delivery coordinates, the **Start Navigation** button appears on the
   order detail screen; tap it.
5. **Confirm instructions and voice** — navigation mounts the Ferrostar
   `NavigationMap` (style from `EXPO_PUBLIC_NAV_MAP_STYLE` or OpenFreeMap
   Liberty), requests foreground location, fetches a route from
   `<apiBaseUrl>/routing/navigation-route`, starts navigation and streams GPS
   fixes. Confirm the turn-by-turn instruction banner renders over the map and
   spoken guidance plays via `expo-speech`; the header **Voice / Muted** button
   toggles the speech volume. A toast (e.g. "No route found to the delivery
   location" / "Unable to start navigation") means the route leg failed — recheck
   that Valhalla and the backend are both up.
6. **End Navigation / Mark Delivered** — the bottom bar offers **End Navigation**
   (stops Ferrostar, removes the location watcher and returns) and
   **Mark Delivered** (calls `markDelivered(orderId)` then returns; the order
   detail screen shows the delivered state).

**Verification status of steps 1–6:** Android emulator — **not executed** (no
emulator/SDK on this host, see above). iOS — **not executed** (Windows, no Xcode).
These steps are the manual acceptance path for a machine with a built dev client.

## Verification performed for this setup

- `npx expo config --type public` — parses, shows all expected plugins.
- `npm run check:sdk-pin` — passes (`expo ^58.0.25`, major 58).
- `npx tsc --noEmit` — passes.
- `npm test` — currently 79 suites / 735 tests (3 skipped, 732 passed). This
  snapshot was 76 suites / 715 tests (3 skipped, 712 passed) when the SDK was
  first wired; it grew with the later navigation tests. The current count was
  re-verified during the Task 6 smoke (see above).
- `npx expo-doctor` — 18/20 checks passed. The 2 failures are **pre-existing and
  unrelated to these packages**: an `android.androidStatusBar` app.json schema
  warning, and patch drift on `expo` (58.0.25 vs ~58.0.26) and `jest-expo`
  (58.0.14 vs ~58.0.15). No new warnings were introduced by the Ferrostar,
  MapLibre, MapLibre-SVG or Expo dev-build packages.
