# GPX Trail Export — Design

Date: 2026-11-17

## Intent / why

Customers and riders can view a delivery's GPS trail in the web and mobile apps, but
there is no way to take that trail out of the system. GPX 1.1 is the universal
interchange format for GPS tracks (Strava, Garmin, etc.). The libraries added today
(RideBeeline's GpxKit / android-rx-gpx-writer, and RustGIS) all converge on the same
GPX 1.1 data model, confirming the target schema. This feature adds a downloadable
GPX file for an order's rider trail, produced by the backend and triggerable from the
mobile rider-trail view.

## Goals

- `GET /api/orders/{id}/rider-trail/gpx` returns a valid GPX 1.1 document for the
  order's rider trail. It always returns `200` with a well-formed GPX document —
  when there is no rider or no recorded points, the `<trkseg>` is simply empty and
  there is no `<rte>` (a file endpoint must not 404 just because data is empty).
- Authorization is identical to the existing `GET /api/orders/{id}/rider-trail`
  (only a user who can `view` the order).
- Document contents:
  - `<metadata>` with `<name>` identifying the order, and `creator` on the root element.
  - A `<trk>` containing one `<trkseg>` of `<trkpt lat lon><time>…</time></trkpt>`
    built from the recorded GPS points (newest/last point is the rider's latest).
  - When Valhalla map matching succeeds, a `<rte>` of `<rtept>` values decoded from
    the matched road polyline (so the user also gets the road-snapped path).
- Mobile exposes a "Download GPX" action on `OrderDetailScreen` for any order that
  has a rider/trail, **including delivered orders** (so exporting a completed trail
  works). The action fetches with auth, writes the file via `expo-file-system`, and
  shares it via `expo-sharing`. It is hidden on the `web` target for now.
- Mobile detects "no trail yet" from the existing trail data it already fetches to
  render the map (do not offer the download until points exist).
- Tests: backend unit tests for the GPX builder and polyline decoder; a feature test
  for the endpoint (happy path, auth denial, no-rider case); mobile tests for the
  new apiClient function and the download action.

## Non-goals

- Elevation (`<ele>`) — not stored in `rider_locations`, so omitted.
- GPX import / replay of trails into `rider_locations`.
- Rider-history bulk export and a web download link (explicitly deferred; the user
  said hold web-map/web work for now).
- Any change to Valhalla routing or the existing JSON trail endpoint's behaviour.

## Anti-goals

- No unauthenticated access to rider trails (location privacy).
- No external/third-party network calls — use only stored data and our local Valhalla.
- No fabricated geometry — only recorded GPS points and real Valhalla-matched geometry.

## Constraints

- Backend: Laravel + PHPUnit; cache driver is `array` in tests; external HTTP must be
  faked in tests (do not hit a real Valhalla).
- The existing `riderTrail` endpoint already wraps `RoutingService::matchTrace` in a
  10-second `Cache::remember`. The GPX endpoint must reuse this logic rather than
  duplicate the query + match sequence.
- No polyline decoder exists in the backend yet. Add a small pure-PHP
  `PolylineDecoder` (configurable precision) with unit tests, unless a decoder is
  already available via Composer.
- Mobile: React Native / Expo. `apiClient` sends a Bearer token and owns token refresh
  privately; the download function must live inside `createApiClient` so it reuses the
  refresh-and-retry flow. `expo-file-system` and `expo-sharing` are **not** direct
  dependencies yet and must be added (SDK 58 compatible versions). Jest mocks exist
  for Expo modules. The action is native-only (`Platform.OS !== 'web'`).
- GPX 1.1 root: `<gpx version="1.1" creator="…" xmlns="http://www.topografix.com/GPX/1/1">`.

## Approaches considered

- **A — Backend endpoint only.** Endpoint + tests, no in-app trigger. Lowest risk but
  the feature is not reachable by users.
- **B — Backend endpoint + mobile download action (chosen).** Smallest slice that is
  usable end-to-end. More moving parts (auth'd file download, filesystem, sharing)
  but all locally testable.
- **C — Full suite** (B + rider-history bulk export + web link). Broadest surface area.

Chosen: **B**, per the human partner's decision.

## Decisions (builder's calls, stated here for correction)

- Path: `GET /api/orders/{id}/rider-trail/gpx`, parallel to the existing JSON endpoint.
- Response headers: `Content-Type: application/gpx+xml; charset=utf-8` and
  `Content-Disposition: attachment; filename="order-{id}-trail.gpx"`.
- Extract a private shared method in `OrderController` that returns the ordered points
  and the optional matched trail; both the JSON and GPX endpoints use it.
- GPX generation lives in a pure `App\Services\GpxService` that takes points + optional
  matched geometry and returns an XML string (no I/O) — trivially unit-testable.
- A `PolylineDecoder` utility (precision-aware) decodes Valhalla's encoded polyline for
  the `<rte>`.
- Content choice: `<trk>` = recorded GPS with timestamps; `<rte>` = matched road
  geometry when present; metadata name = order identifier.
- Mobile: add `downloadOrderRiderTrailGpx(orderId)` to `apiClient` (auth'd fetch to a
  blob/ArrayBuffer via the existing refresh flow, with error handling for non-2xx),
  plus a "Download GPX" button on `OrderDetailScreen` (all orders with a rider/trail,
  including delivered) that writes to the cache directory and shares the file, with
  graceful handling of "no trail yet" and failure states. Hidden on `web`.
- Builder-check resolutions (settled): add `expo-file-system` + `expo-sharing` as
  direct deps; native-only; reuse `apiClient` refresh; empty trail = `200` empty GPX.

## What is left to the builder

Covered by the implementation plan (writing-plans): exact files, edit order, test
cases, and verification commands.
