# Local Valhalla routing setup

## Kokstad local graph

With Docker running and the scripted Valhalla image already available locally, run
`./scripts/build-kokstad-routing.ps1` from the repository root. The build reads the shared
Kokstad extract and writes generated tiles under `.scratch/kokstad-routing` in this checkout.
It does not change the shared map files.

After starting a Valhalla instance using that directory and its `valhalla.json`, run
`node scripts/verify-kokstad-routing.mjs`. Set `VALHALLA_BASE_URL` to the instance URL if
it differs from `http://127.0.0.1:8002`. Set `KOKSTAD_ROUTE_POINTS` to a JSON array of
`{ "lat": ..., "lon": ... }` points to check a known local journey. The default points
are approximate seed coordinates and should be replaced with confirmed road locations.

Valhalla serves real road routes for `calculateRoute`/`getRouteGeometry` (road distance + baseline ETA) and `matchTrace` (map-matched rider trails). The backend falls back to a labelled straight-line (haversine) estimate whenever Valhalla is unavailable.

## Status (all gates met)

- G1 mobile typecheck, G2 frontend typecheck, G3 backend suite (507), G4 routing tests,
  G5 rider-trail tests, G6 frontend suite (627), G7 mobile suite (732/3 skipped),
  G8 valhalla-service — all verified via `node scripts/verify-gate.mjs <gate>`
  (re-verified 2026-11-18; backend 507 passed/1713 assertions, frontend 627 passed,
  mobile 732 passed/3 skipped).

## Prerequisites

- Docker Desktop running with ≥4 GB VM RAM (host is memory-constrained: close heavy apps
  before the tile build).
- `assets/maps/south-africa.osm.pbf` (452 MB, gitignored, present locally).
- Images pulled: `valhalla/valhalla:run-latest` and `ghcr.io/valhalla/valhalla-scripted:latest`
  (both already present in Docker).

## Steps

### 1. Extract a Durban metro bounding box (~46 MB PBF)

```bash
docker run --rm -v <repo>/assets/maps:/data iboates/osmium extract \
  --bbox 30.70,-30.05,31.30,-29.65 \
  --set-bounds \
  -o /data/durban.osm.pbf -O /data/south-africa.osm.pbf
```

Output: `assets/maps/durban.osm.pbf` (~46 MB).

### 2. Build routing tiles (use the scripted image; it has all `valhalla_build_*` binaries)

The plain `valhalla/valhalla:run-latest` crashes (`(munmap): Invalid argument`) when its
tiles live on a Windows bind mount, because Valhalla memory-maps `.gph` files. The
`valhalla-scripted` image loads tiles from inside the container filesystem, so:

```bash
# scratch dir holds the tiles writable (valhalla.json + hashes are written there)
mkdir -p assets/maps/scratch/valhalla_tiles
cp -r assets/maps/tiles/* assets/maps/scratch/valhalla_tiles/   # after tile build below

docker run -dit --name valhalla-service -p 8002:8002 -m 3500m \
  -e build_admins=False -e build_time_zones=False -e build_tar=False \
  -e use_default_speeds_config=False \
  -v <repo>/assets/maps/scratch:/custom_files:rw \
  ghcr.io/valhalla/valhalla-scripted:latest build_tiles
```

### 3. Build the tiles from the Durban extract (one-off)

```bash
docker run --rm -m 3500m \
  -v <repo>/assets/maps:/data:ro \
  -v <repo>/assets/maps/scratch:/custom_files:rw \
  ghcr.io/valhalla/valhalla-scripted:latest /bin/sh -c \
  'valhalla_build_config --mjolnir-tile-dir /custom_files/valhalla_tiles \
     --mjolnir-tile-extract /custom_files/valhalla_tiles > /custom_files/valhalla.json && \
   valhalla_build_tiles -c /custom_files/valhalla.json -e build /data/durban.osm.pbf && \
   valhalla_build_tiles -c /custom_files/valhalla.json -s enhance /data/durban.osm.pbf'
```

This writes `*.gph` tiles + `valhalla.json` into `assets/maps/scratch/valhalla_tiles/`
(~29 MB). Re-run only if the PBF changes.

### 4. Serve on port 8002

Use the running container from step 2 (it serves once tiles exist). If recreating:

```bash
docker run -dit --name valhalla-service -p 8002:8002 -m 3500m \
  -e build_admins=False -e build_time_zones=False -e build_tar=False \
  -e use_default_speeds_config=False \
  -v <repo>/assets/maps/scratch:/custom_files:rw \
  ghcr.io/valhalla/valhalla-scripted:latest build_tiles
```

### 5. Wire the backend

In `backend/.env` (already present):

```
ROUTING_PROVIDER=valhalla
VALHALLA_BASE_URL=http://127.0.0.1:8002
```

Restart `php artisan serve` so the env is picked up.

### 6. Verify

```bash
node scripts/verify-gate.mjs valhalla-service
```

Posts a real road route and a `trace_route` map-match against `127.0.0.1:8002` and asserts a
polyline shape plus non-zero distance/time.

### Notes

- The Durban bbox covers the metro used by seed/test coordinates (-29.8587, 31.0218).
- `tile_dir`/`tile_extract` point at `/custom_files/valhalla_tiles`; `valhalla_service`
  reads `/custom_files/valhalla.json` directly (no tar step).
- Traffic/admin/timezone DBs are disabled (not needed for road routes/traces on this
  extract); the service logs benign "could not be loaded" warnings for them.
- If Docker/OOM crashes mid-build, run `wsl --shutdown` to release memory, restart Docker
  Desktop, then re-run from step 3.
