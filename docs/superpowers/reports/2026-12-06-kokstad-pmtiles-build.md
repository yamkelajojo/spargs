# Kokstad PMTiles build — 2026-12-06

Status: BUNDLED — both archives are tracked in this repository and Metro exports them into the Android bundle. Native rendering on a device/emulator remains unverified (same gate as the 2026-11-18 Durban proof).

## What was built

| Archive | Bytes | Source layer | Tiles | Zooms |
| --- | --- | --- | --- | --- |
| `mobile/assets/maps/tiles/kokstad/kokstad-major-roads.pmtiles` | 84,047 | `roads` | 261 | 10–16 |
| `mobile/assets/maps/tiles/kokstad/kokstad-places.pmtiles` | 57,725 | `places` | 54 | 10–16 |

Coverage: OSM extract bbox `-30.57683…-30.51703`, `29.38396…29.48576` — a ~10 km box around Kokstad (`-30.5472, 29.4244`). Both archives carry the `PMTiles` magic header, and `rustgis-cli info` reports `sourceLayers: roads` / `places` at `minZoom 0 / maxZoom 14` (the archive header; the style requests 10–16 and MapLibre overzooms from the highest stored tile).

Roads: 46 features where `highway\u0020IN\u0020('motorway','trunk','primary','secondary','tertiary')`. Places: 40 named points (`place\u0020IS\u0020NOT\u0020NULL\u0020OR\u0020name\u0020IS\u0020NOT\u0020NULL`) — the extract genuinely contains only two `place=` nodes (town, suburb), so the layer also carries named shops, amenities and landmarks that give the rider reference points.

## Source provenance

- Original: `C:\Users\Acer\Downloads\map.osm` — OSM XML (4.29 MB, `openstreetmap-cgimap` export) whose `<bounds>` exactly match the box above. Kept by the requester outside the repo.
- Converted to `assets/maps/kokstad.osm.pbf` (176,357 bytes) with pyosmium 4.3.2 (`SimpleWriter`; XML → PBF, format inferred from the `.pbf` extension). The file lives behind the `assets/maps` junction (shared map data, gitignored by design).
- One harmless warning on read: `1 ways or relations refer to nodes or ways the file doesn't hold` — same notice the Durban extract produces; layer counts are intact (741 points, 1,055 lines, 297 multipolygons).

## Reproduction

From the repository root, with the RustGIS checkout built at `C:\Users\Acer\.opensrc\repos\github.com\opengeos\RustGIS\main`:

```powershell
# 1. XML -> PBF (pyosmium; write to a *.osm.pbf name so the format is inferred)
python -c "import osmium; w=osmium.SimpleWriter('assets/maps/kokstad.osm.pbf'); T=type('T',(osmium.SimpleHandler,),{'node':lambda s,o:w.add(o),'way':lambda s,o:w.add(o),'relation':lambda s,o:w.add(o)}); T().apply_file(r'C:\Users\Acer\Downloads\map.osm'); w.close()"

$cli = 'C:\Users\Acer\.opensrc\repos\github.com\opengeos\RustGIS\main\target\release\rustgis-cli.exe'
$pbf = 'C:\Users\Acer\Documents\Software\2026\spargs\assets\maps\kokstad.osm.pbf'
# PowerShell splits native args on spaces, so every space inside a JSON string
# value must be written as the six characters \u0020 (e.g. kokstad\u0020lines).
$selR = '{\"tool\":\"selectByAttributes\",\"params\":{\"input\":\"kokstad\u0020lines\",\"where\":\"highway\u0020IN\u0020(''motorway'',''trunk'',''primary'',''secondary'',''tertiary'')\"}}'
$expR = '{\"tool\":\"vectorToPmtiles\",\"params\":{\"input\":\"kokstad\u0020lines\",\"minZoom\":10,\"maxZoom\":16,\"sourceLayer\":\"roads\",\"output\":\"C:/Users/Acer/Documents/Software/2026/spargs/mobile/assets/maps/tiles/kokstad/kokstad-major-roads.pmtiles\"}}'
& $cli run --data $pbf --cmd ('gp.run='+$selR) --cmd ('gp.run='+$expR)

$selP = '{\"tool\":\"selectByAttributes\",\"params\":{\"input\":\"kokstad\u0020points\",\"where\":\"place\u0020IS\u0020NOT\u0020NULL\u0020OR\u0020name\u0020IS\u0020NOT\u0020NULL\"}}'
$expP = '{\"tool\":\"vectorToPmtiles\",\"params\":{\"input\":\"kokstad\u0020points\",\"minZoom\":10,\"maxZoom\":16,\"sourceLayer\":\"places\",\"output\":\"C:/Users/Acer/Documents/Software/2026/spargs/mobile/assets/maps/tiles/kokstad/kokstad-places.pmtiles\"}}'
& $cli run --data $pbf --cmd ('gp.run='+$selP) --cmd ('gp.run='+$expP)
```

## Where the archives live and why

The archives are **tracked in this repository** under `mobile/assets/…`, not behind the `assets/maps` junction:

- The junction (`assets/maps/` → `cannacollective/assets/maps`) is gitignored by design ("shared map data, never duplicate or commit"), so anything placed there is invisible to `spargs` git — a fresh clone would have no rider map.
- `mobile/assets` is tracked, sits inside the Metro project root (no extra `watchFolders` entry needed), and matches Expo's default `assetBundlePatterns`, so a standalone build copies the archives automatically.
- The shared junction keeps holding the *sources* (`kokstad.osm.pbf`, `durban.osm.pbf`, `south-africa.osm.pbf`) for GIS tooling.

`.gitattributes` LFS rule for `assets/maps/tiles/durban/*.pmtiles` was left as-is (it covers the old shared location only); the new files are small enough (~142 KB total) to live as plain git blobs.

## Wiring changes

- `mobile/src/features/rider/durbanOfflineMap.ts` → `offlineMap.ts`; `getDurbanOfflineMapStyle()` → `getOfflineMapStyle()`; style/source ids now `kokstadRoads` / `kokstadPlaces`; require depth 3 (was 4) to reach `mobile/assets/`.
- `RiderNavigationScreen.tsx` and both rider test mocks follow the rename; `offline-map-proof/index.tsx` imports the new symbol, its status copy reads "Offline Kokstad map loaded", and its camera centres on `29.4244, -30.5472`.
- `mobile/metro.config.js`: dropped the repo-root `assets/maps/tiles/durban` watch folder (and the now-unused `path` import); `offline-map-proof/metro.config.js` watches `../assets/maps/tiles/kokstad`.
- `offline-map-proof/app.json` / `package.json`: renamed to `Kokstad Offline Map Proof` / `spargs-offline-map-proof`, package `za.co.spargs.offlinemapproof` (was `club.cannacollective.*`).

## Verification

- `npx tsc --noEmit` — clean.
- `npx jest` — 82/82 suites, 761 passed, 3 skipped (baseline unchanged; jest maps `\.pmtiles$` to a stub, so it does not prove resolution).
- `npx expo export --platform android` — succeeded, and `metadata.json` lists both archives under `fileMetadata.android.assets` with `ext: "pmtiles"` (84,047 / 57,725 bytes, `PMTiles` magic verified on the exported files). This is the proof that Metro resolves, bundles and registers them.

## Remaining acceptance gate

Unchanged from the 2026-11-18 report: PMTiles rendering with networking disabled on an Android emulator/device (and later iOS) is still unverified. The offline-map-proof app is the harness for that gate.
