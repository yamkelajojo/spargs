import { Asset } from 'expo-asset';

// Bundled vector archives covering Kokstad, built from the local OSM extract
// with the RustGIS clip → vectorToPmtiles pipeline (see
// docs/superpowers/reports/2026-11-18-mobile-map-pmtiles-proof.md for the
// original Durban recipe). Tracked under mobile/assets so a fresh clone
// bundles them without the shared assets/maps junction.
const roadsArchive = require('../../../assets/maps/tiles/kokstad/kokstad-major-roads.pmtiles');
const placesArchive = require('../../../assets/maps/tiles/kokstad/kokstad-places.pmtiles');

type PmtilesSource = {
  type: 'vector';
  url: string;
  attribution: string;
  minzoom: number;
  maxzoom: number;
};

type MapStyle = {
  version: 8;
  name: string;
  sources: Record<string, PmtilesSource>;
  layers: Array<Record<string, unknown>>;
};

async function localAssetUri(moduleId: number): Promise<string> {
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();
  const uri = asset.localUri;
  if (!uri?.startsWith('file://')) {
    throw new Error('Bundled Kokstad map archive was not copied to local device storage');
  }
  return uri;
}

/** Load a self-contained style whose only tile sources are bundled local files. */
export async function getOfflineMapStyle(): Promise<string> {
  const [roadsUri, placesUri] = await Promise.all([
    localAssetUri(roadsArchive),
    localAssetUri(placesArchive),
  ]);

  const style: MapStyle = {
    version: 8,
    name: 'Kokstad offline roads',
    sources: {
      kokstadRoads: {
        type: 'vector',
        url: `pmtiles://${roadsUri}`,
        attribution: '© OpenStreetMap contributors',
        minzoom: 10,
        maxzoom: 16,
      },
      kokstadPlaces: {
        type: 'vector',
        url: `pmtiles://${placesUri}`,
        attribution: '© OpenStreetMap contributors',
        minzoom: 10,
        maxzoom: 16,
      },
    },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#e9e5dc' } },
      {
        id: 'major-roads',
        type: 'line',
        source: 'kokstadRoads',
        'source-layer': 'roads',
        paint: {
          'line-color': '#cf7548',
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.8, 16, 4],
          'line-opacity': 0.9,
        },
      },
      {
        id: 'settlements',
        type: 'circle',
        source: 'kokstadPlaces',
        'source-layer': 'places',
        paint: {
          'circle-color': '#586b58',
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 16, 4],
          'circle-stroke-color': '#f7f4ed',
          'circle-stroke-width': 1,
        },
      },
    ],
  };

  return JSON.stringify(style);
}
