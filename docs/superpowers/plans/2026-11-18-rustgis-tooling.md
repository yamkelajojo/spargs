# RustGIS Tooling — Implementation Plan

**Date:** 2026-11-18<br>
**Branch:** `feat/rustgis-tooling` (from `main` at f96fc71)<br>
**Status:** In progress — Milestone A<br>
**Design:** docs/superpowers/specs/2026-11-18-rustgis-tooling-design.md<br>
**Ledger:** .superpowers/sdd/2026-11-18-rustgis-tooling/progress.md

## Human decisions (binding)

1. **A-Then-B:** Milestone A = offline Durban map tiles; Milestone B = trail processing CLI.
2. **Commit built tiles** to `assets/maps/` via Git LFS.
3. **Integrated cohesive system:** backend invokes the RustGIS trail CLI (shell_exec) so trail processing is part of one system.
4. **Reuse existing Durban extract** `assets/maps/south-africa.osm.pbf` (untracked).

## Milestone A — Offline Durban map tiles (remove OpenFreeMap dependency)

### Task 1 — Build rustgis-cli from source on Windows (toolchain de-risk)

**Goal:** Prove RustGIS builds on this machine and the CLI works, before committing to tiles.

**Steps:**
1. Confirm Rust toolchain: `rustc --version` (need ≥ 1.90), `cargo --version`.
2. `cd C:\Users\Acer\.opensrc\repos\github.com\opengeos\RustGIS\main`; `cargo build --release` (or `--bin rustgis-cli`). Note: this may take a while on first build.
3. Run `.\target\release\rustgis-cli.exe commands` and `.\target\release\rustgis-cli.exe tools` to list available command IDs and geoprocessing tools.
4. Sanity-check `rustgis-cli info` / `render` against a tiny sample GeoJSON if one exists in the repo; otherwise create a minimal sample in the SDD workspace (not committed).
5. Record exact build command, output binary path, and any toolchain quirks in `vendor/rustgis/` README-style doc (create `docs/rustgis-tooling.md` later).

**Interfaces produced:** none committed yet (de-risking task). Output: a working `rustgis-cli` binary and documented build command.

**Exit criteria:** `cargo build --release` succeeds; `rustgis-cli commands` and `tools` print non-empty lists.

### Task 2 — Offline Durban tile pipeline (MBTiles/PMTiles from OSM PBF) + commit via Git LFS

**Goal:** Build offline map tiles for Durban from `assets/maps/south-africa.osm.pbf` and commit them.

**Steps:**
1. Review RustGIS `tiles` crate (`crates/tiles/src/mbtiles.rs`, `pctiles.rs`, `mvt.rs`, `source.rs`, `draw.rs`) to find the CLI path for building tiles from an OSM PBF source (likely via `render`/`run` with an Overture/OSM source, or a dedicated tile-build command).
2. Determine the Durban bounding box from the existing PBF (or reuse a documented Durban bbox; do not re-extract per decision #4).
3. Build MBTiles (and/or PMTiles) for Durban at useful zoom levels (e.g. z10–z16 for city navigation). Output to `assets/maps/tiles/durban/`.
4. Initialize Git LFS if not present (`git lfs install`), track `assets/maps/tiles/**`, add + commit the tiles via LFS.
5. Document the exact build command + zoom levels in `docs/rustgis-tooling.md`.

**Interfaces produced:**
- `assets/maps/tiles/durban/*.mbtiles` (and/or `.pmtiles`) — consumed by Task 3 (mobile) and referenced by Task 5/backend config.
- `docs/rustgis-tooling.md` — build command, zoom levels, LFS tracking.

**Exit criteria:** Tiles exist under `assets/maps/tiles/durban/`, are tracked by Git LFS, and `git lfs ls-files` lists them. A sample tile renders (mobile Task 3 verifies).

### Task 3 — Mobile MapLibre offline-tiles config (replace OpenFreeMap dependency)

**Goal:** Configure the rider map (MapLibre, already bundled via Ferrostar) to load local Durban tiles instead of fetching the keyless OpenFreeMap Liberty style.

**Steps:**
1. Add the local tile source URL/style to mobile config (e.g. `mobile/src/lib/map.ts` or existing map config). Point at the bundled `assets/maps/tiles/durban/` via Expo asset path or file URL.
2. Keep OpenFreeMap as a documented fallback only when online/tiles missing; default = local offline tiles.
3. Update `app.json` if needed (no new native modules expected — MapLibre already present from Ferrostar).
4. Tests: verify the tile source resolves to the local path; no network call to OpenFreeMap by default.
5. `npx tsc --noEmit` and full `npm test` stay green.

**Interfaces produced:** mobile tile-source config; mock-friendly so tests don't need tiles present.

**Exit criteria:** Map uses local tiles by default; typecheck + tests green.

### Milestone A acceptance
- Durban tiles built + committed via LFS.
- Mobile map defaults to local tiles; OpenFreeMap only a fallback.
- Gates green.

---

## Milestone B — Trail processing CLI (integrated into backend)

### Task 4 — Trail processing CLI tool (RustGIS analysis)

**Goal:** A RustGIS-based CLI that validates/simplifies rider GPS traces and computes trail stats (distance, elevation where DEM available).

**Steps:**
1. Review RustGIS `analysis` crate (`buffer.rs`, `convert.rs`, `join.rs`, `merge.rs`, `network.rs`, `selection.rs`, `repair.rs`, `geodesic.rs`) and `data` crate (GeoJSON/GPX readers) for trace cleaning + distance.
2. Build a focused trail-processing tool — either as a `rustgis-cli` plugin/command or a small Rust binary using `rustgis-analysis` + `rustgis-data` — that:
   - reads a rider GPS trace (GeoJSON/GPX),
   - validates + simplifies (removes outliers/jitter),
   - computes trail distance (geodesic) and, if a DEM tile is available, elevation stats,
   - outputs cleaned GeoJSON + a JSON stats summary.
3. Build in release mode; output binary to `vendor/rustgis/bin/` (or `scripts/`) — decide tracking (LFS if large, else commit source + build step).
4. Test against a sample Durban rider trace (create in SDD workspace, not committed unless small).
5. Document usage + output schema.

**Interfaces produced:**
- Trail CLI binary (path TBD) + output schema (cleaned GeoJSON + stats JSON).
- Sample trace + expected output for tests.

**Exit criteria:** CLI runs end-to-end on a sample trace; produces cleaned trace + stats; documented.

### Task 5 — Backend integration — Laravel invokes trail CLI via shell_exec

**Goal:** Make trail processing part of the product: when rider GPS is saved against an active delivery order, the backend invokes the trail CLI, stores the cleaned trail + stats, and mobile can display them.

**Steps:**
1. Add a backend service (e.g. `app/Services/TrailProcessingService.php`) that:
   - locates the built trail CLI binary,
   - writes rider GPS points to a temp GeoJSON/GPX,
   - invokes the CLI via `shell_exec` (or `Symfony Process` if already a dep; else `shell_exec` with escapeshellarg),
   - parses the cleaned trace + stats JSON,
   - stores cleaned trail geometry + distance/elevation stats against the order/rider-trail record.
2. Add route/controller if not already present (reuse rider-trail route from GPX phase).
3. Tests: feature test mocking `shell_exec` to return a known cleaned trace + stats; verify storage; verify error path (CLI missing/fails → graceful fallback, don't block trail save).
4. `php artisan test` full suite stays green (507+).
5. Mobile: optional — display cleaned trail stats on OrderDetail/trail screen if a field exists; otherwise just store for later use.

**Interfaces produced:**
- `TrailProcessingService` + route + DB storage for cleaned trail/stats.
- Tests mocking shell_exec.

**Exit criteria:** Backend invokes CLI, stores cleaned trail + stats, graceful on CLI failure; full backend suite green.

### Milestone B acceptance
- Trail CLI integrated into backend flow; cleaned trails stored.
- Gates green.

---

## Task 6 — Gates, docs, final review + fix wave

**Steps:**
1. Run all six gates; capture counts; update `GATES.md` / `docs/rustgis-tooling.md` / `docs/routing-valhalla.md` as needed.
2. Write `docs/rustgis-tooling.md` (build commands, tile build, CLI usage, backend integration, verified/not-verified status).
3. Final whole-branch review (spec compliance + quality).
4. Fix wave for any Critical/Important findings; re-review.
5. Merge to `main` and push (per human choice).

**Exit criteria:** All six gates pass; docs accurate; review clean.

---

## Execution mode

Subagent-driven: one implementer subagent + one reviewer subagent per task, following the established pattern (brief → implement → report → review-package → review → fix wave if needed). No work on `main` without explicit consent.
