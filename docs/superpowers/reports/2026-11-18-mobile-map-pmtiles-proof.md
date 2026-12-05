# Mobile PMTiles proof — 2026-11-18

Status: PARTIAL — archive generation is proven; rendering in the native mobile app offline remains unverified.

## What was proved

- Source: `assets/maps/durban.osm.pbf` (48,358,630 bytes; RustGIS imports it directly).
- A 0.02° × 0.02° central Durban clip around 31.01–31.03°E, 29.87–29.85°S retained 1,512 line features.
- RustGIS exported an 829,109-byte PMTiles v3 vector archive with 41 tiles at zooms 10–16. Header bytes independently confirm vector tile type and min/max zoom 10/16.
- RustGIS can read the resulting archive and reports the `roads` source layer.
- Archive: `assets/maps/tiles/durban/proof/roads-core-small-z10-16.pmtiles`.

This is a renderer proof fixture only, not city coverage. Its 2 km² extent must not become the default rider map.

## Reproduction

From the repository root, with the RustGIS checkout built at `C:\Users\Acer\.opensrc\repos\github.com\opengeos\RustGIS\main`:

```powershell
$geo='{"type":"FeatureCollection","features":[{"type":"Feature","properties":{"name":"durban_cbd_proof"},"geometry":{"type":"Polygon","coordinates":[[[31.01,-29.87],[31.03,-29.87],[31.03,-29.85],[31.01,-29.85],[31.01,-29.87]]]}}]}'
Set-Content assets/maps/scratch/pmtiles-proof/durban-core-small.geojson $geo -NoNewline
$clip=@{tool='clip';params=@{input='durban lines';clip='durban-core-small';output='durban_core_small_lines'}} | ConvertTo-Json -Depth 4 -Compress
$export=@{tool='vectorToPmtiles';params=@{input='durban_core_small_lines';minZoom=10;maxZoom=16;sourceLayer='roads';output='assets/maps/scratch/pmtiles-proof/roads-core-small-z10-16.pmtiles'}} | ConvertTo-Json -Depth 4 -Compress
& 'C:\Users\Acer\.opensrc\repos\github.com\opengeos\RustGIS\main\target\release\rustgis-cli.exe' run --data assets/maps/durban.osm.pbf --data assets/maps/scratch/pmtiles-proof/durban-core-small.geojson --cmd "gp.run=$clip" --cmd "gp.run=$export"
```

The source extract emits a RustGIS warning that 29 ways/relations refer to absent nodes/ways. The exporter also dropped 38 geometry parts that collapsed or became invalid during integer quantization. These notices did not prevent a valid archive from being written.

## Mobile integration finding

The app already has a MapLibre Native renderer in the Ferrostar rider navigation screen. The installed React Native wrapper resolves to MapLibre Native Android 13.6.1; its PMTiles support is documented from Android 11.7.0. Current MapLibre iOS documentation also describes local PMTiles support. A local style can therefore point a vector source at `pmtiles://file://<absolute archive path>` after the archive is packaged/copied to app storage. The style must be bundled too; the archive does not contain map styling.

References: [MapLibre Android PMTiles](https://maplibre.org/maplibre-native/android/examples/data/PMTiles/), [MapLibre iOS PMTiles](https://maplibre.org/maplibre-native/ios/latest/documentation/maplibre-native-for-ios/pmtiles/).

## Remaining acceptance gate

An Android 14 emulator is available on this host. Metro successfully bundled the PMTiles assets for the proof app, but neither native build reached installation. The release build failed at `:app:buildCMakeRelWithDebInfo[arm64-v8a]`:

```text
ninja: error: mkdir(CMakeFiles/appmodules.dir/C_/Users/Acer/Documents/Software/2026/cannacollective/mobile/offline-map-proof/android/app/build/generated): No such file or directory
```

The x86_64 debug build also failed before installation because Gradle could not download `androidx.lifecycle:lifecycle-process:2.10.0` from Google Maven; the TLS handshake was terminated by the remote host. Therefore PMTiles rendering in the actual React Native MapLibre view with networking disabled remains unverified. The proof fixture is not the default rider map; the separate Durban archives used by the app are tracked with Git LFS. After Android rendering is confirmed, the remaining map acceptance work is to check broader Durban coverage and verify iOS on macOS/Xcode.
