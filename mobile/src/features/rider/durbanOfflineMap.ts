import { Asset } from 'expo-asset';

// The bundled vector archive currently covers Durban only; Kokstad tiles are
// still to be generated. Everything else in the app defaults to Kokstad.
const roadsArchive = require('../../../../assets/maps/tiles/durban/durban-major-roads.pmtiles');
const placesArchive = require('../../../../assets/maps/tiles/durban/durban-places.pmtiles');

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
    throw new Error('Bundled Durban map archive was not copied to local device storage');
  }
  return uri;
}

/** Load a self-contained style whose only tile sources are bundled local files. */
export async function getDurbanOfflineMapStyle(): Promise<string> {
  const [roadsUri, placesUri] = await Promise.all([
    localAssetUri(roadsArchive),
    localAssetUri(placesArchive),
  ]);

  const style: MapStyle = {
    version: 8,
    name: 'Durban offline roads',
    sources: {
      durbanRoads: {
        type: 'vector',
        url: `pmtiles://${roadsUri}`,
        attribution: '© OpenStreetMap contributors',
        minzoom: 10,
        maxzoom: 16,
      },
      durbanPlaces: {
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
        source: 'durbanRoads',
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
        source: 'durbanPlaces',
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
