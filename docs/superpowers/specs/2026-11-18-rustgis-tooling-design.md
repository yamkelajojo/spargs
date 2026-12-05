# RustGIS Tooling Design

**Date:** 2026-11-18<br>
**Status:** Draft — awaiting human approval<br>
**Phase:** Third phase (after GPX Trail Export and Ferrostar Navigation). Web maps remain on hold.

## Intent and why

The cannacollective product runs a local Valhalla instance for Durban road routing and map-matched rider trails. Rider GPS is saved against active delivery orders; the app shows matched trails or GPS points. Two known concerns from the previous phase:

1. The mobile map depends on a **keyless OpenFreeMap Liberty style** — an external runtime dependency we don't control.
2. Trail data flows through PHP/Valhalla only; there is no independent geo-processing tool for validating, simplifying, or enriching rider trails.

RustGIS (`C:\Users\Acer\.opensrc\repos\github.com\opengeos\RustGIS\main`, v0.7.0) is a Rust geospatial toolkit with a CLI (`rustgis-cli`), a `tiles` crate (MBTiles, PMTiles, MVT, COG, STAC, Overture, Overpass, DEM), an `analysis` crate (buffer, convert, join, merge, network, selection, repair tools), and a `data` crate (GeoJSON, EsriPB, FileGDB, raster, sheets, ...). It is a natural fit for adding offline geo tooling to the product.

This phase builds a RustGIS-based tool that serves the product — either an offline map-tile pipeline for Durban, a trail-processing CLI, or both — and integrates just enough of it into the backend/mobile to be useful, without reimplementing Valhalla routing or Ferrostar navigation.

## Goals

- Add a RustGIS-built capability that the cannacollective product actually uses (offline maps and/or trail processing).
- Keep routing/ETA/map-matching on Valhalla — RustGIS does not replace the road engine.
- Everything testable/gated like previous phases: typecheck + tests stay green, no new external runtime dependencies beyond what's documented.
- Work on Windows with available toolchain (Rust, Cargo); no assumption of Linux/macOS.

## Non-goals

- Replacing Valhalla for road routing or ETA.
- Replacing Ferrostar/NavigationMap for rider turn-by-turn navigation.
- A full desktop GIS or web map server (web maps remain on hold).
- Publishing RustGIS crates or a custom Rust package registry.
- iOS/Android native Rust bindings (unless a chosen approach needs them).

## Approaches considered

| | Approach | What it builds | Value to product | Risk / cost | Verdict |
|---|---|---|---|---|---|
| **A** | **Offline Durban map tiles** — build MBTiles/PMTiles from `assets/maps/south-africa.osm.pbf` using RustGIS `tiles` crate; commit tiles to `assets/maps/`; mobile reads them via MapLibre (already bundled from Ferrostar) instead of fetching OpenFreeMap. | Tile-building pipeline + committed tiles + mobile config to use local tiles | Removes the keyless external style dependency; offline-capable maps; uses data we already have. | RustGIS tile build from OSM PBF may need toolchain (GDAL/protobuf) and tuning; tile size could be large. | **Strong candidate** |
| **B** | **Trail processing CLI** — small RustGIS-based CLI that validates/simplifies rider GPS traces (GPX/GeoJSON), computes trail stats (distance, elevation from DEM), snaps to road; backend invokes it or it runs as a preprocessing step. | `rustgis-cli`-based trail tool + backend invocation + tests | Independent trail QA; elevation enrichment; cleaner trail data for display and GPX export. | Integration into PHP backend via `shell_exec` is a new pattern; needs care to stay fast and safe. | **Strong candidate** |
| **C** | **Minimal / evaluation only** — build `rustgis-cli` from source, run it against sample Durban data, document what it can do; defer product integration to a later phase. | Built binary + smoke report | Lowest risk; validates the toolchain works on this machine. | No product change this phase; defers value. | Fallback if A/B prove too costly |

Recommendation: **A first** (offline tiles — direct product benefit, addresses a documented concern, uses existing assets), then **B** if toolchain proves manageable. **C** only as a de-risking fallback.

## Constraints

- Windows dev machine; Rust/Cargo available (RustGIS requires Rust 1.90+ per workspace). Android NDK and Rust Android targets were installed for Ferrostar; desktop Rust build should be simpler.
- `assets/maps/south-africa.osm.pbf` already present and intentionally untracked (large binary). Tiles built from it are also large binaries — decide tracking (Git LFS vs. untracked + build-on-demand) consistently with existing asset policy.
- Backend is Laravel 11 / PHP 8.2; mobile is Expo SDK 58 / RN 0.88.1. No new Composer/npm dependency should be added unless justified.
- All six existing gates must stay green: `mobile-typecheck`, `frontend-typecheck`, `backend-tests`, `frontend-tests`, `mobile-tests`, `valhalla-service`.

## Open questions (need your choice)

1. **Primary deliverable:** Offline tiles (A), trail CLI (B), or both (A then B)?
2. **Tile tracking:** commit built tiles to git (with Git LFS) or keep untracked and document a build step (consistent with how `assets/fonts/`, `assets/maps/`, `valhalla-src/` stay untracked)?
3. **Backend integration for B:** `shell_exec` to a CLI binary, or keep the CLI standalone for now?
4. **Durban bbox:** reuse the existing `south-africa.osm.pbf` Durban extract, or re-extract?

## What "done" looks like (to be refined in the plan)

- A design doc (this file) approved by you.
- A task plan in `docs/superpowers/plans/` with milestones, each with implementer+reviewer subagent tasks (following the established subagent-driven pattern).
- Working RustGIS tooling integrated enough to demonstrate value.
- All six gates still green.
- Docs updated (`docs/routing-valhalla.md` or a new `docs/rustgis-tooling.md`).

Please confirm which approach(es) you want (A / B / A-then-B / C), the tile-tracking preference, and any scope adjustments. Once approved, I'll write the task plan and begin execution.