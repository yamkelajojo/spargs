/**
 * Map styles for the MapLibre renderer.
 *
 * OSM_RASTER_STYLE is the default for in-app map previews: OpenStreetMap
 * raster tiles need no API key and no Google Maps SDK, so the same style
 * works on Android now and on iOS later without a platform-specific map
 * provider. Rider navigation keeps its bundled offline Kokstad PMTiles style
 * (see features/rider/offlineMap.ts) because it must work without signal.
 */
export const OSM_RASTER_STYLE = JSON.stringify({
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
});
