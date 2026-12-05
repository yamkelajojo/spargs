import type { ApiStore } from './types';

/**
 * Local fallback store catalog for Canna Collective kiosk & lounge locations
 * across South Africa. These are merged with API-fetched stores in Checkout
 * so riders/customers outside Durban can still select a fulfillment store.
 *
 * Coordinates are approximate (centre of the shopping centre/mall).
 * delivery_radius_km is a conservative 10 km for each location.
 */
export const LOCAL_STORES: ApiStore[] = [
  // --- Gauteng ---
  {
    id: 1001,
    name: 'Canna Collective Centurion',
    slug: 'centurion',
    address: 'Mall, 1269 Gordon Hood Rd, Centurion Central, Centurion, 0157',
    phone: '082 512 3544',
    latitude: -25.8594,
    longitude: 28.1824,
    delivery_radius_km: 10,
    is_active: true,
  },
  {
    id: 1002,
    name: 'Canna Collective Bedford',
    slug: 'bedford',
    address: 'BEDFORD CENTRE, VAN DER LINDE RD GERMISTON, JOHANNESBURG, 2007',
    phone: '063 683 8559',
    latitude: -26.2132,
    longitude: 28.1465,
    delivery_radius_km: 10,
    is_active: true,
  },
  {
    id: 1003,
    name: 'Canna Collective Brooklyn',
    slug: 'brooklyn',
    address: 'BROOKLYN MALL, CNR VEALE & FEHRSEN ST NIEUW MUCKLENEUK, PRETORIA, 0145',
    phone: '063 683 8559',
    latitude: -25.7564,
    longitude: 28.2364,
    delivery_radius_km: 10,
    is_active: true,
  },
  {
    id: 1004,
    name: 'Canna Collective Eastgate',
    slug: 'eastgate',
    address: 'EASTGATE SHOPPING CENTRE, 43 BRADFORD RD BEDFORDVIEW, JOHANNESBURG, 2008',
    phone: '082 512 3933',
    latitude: -26.1594,
    longitude: 28.1088,
    delivery_radius_km: 10,
    is_active: true,
  },
  {
    id: 1005,
    name: 'Canna Collective Menlyn',
    slug: 'menlyn',
    address: 'MENLYN PARK SHOPPING CENTRE ATTERBURY RD & LOIS AVE, PRETORIA, 0063',
    phone: '082 512 3967',
    latitude: -25.7697,
    longitude: 28.2443,
    delivery_radius_km: 10,
    is_active: true,
  },
  {
    id: 1006,
    name: 'Canna Collective Sandton',
    slug: 'sandton',
    address: '4th Flr, Sandton City, 83 Rivonia Rd, Sandhurst, Sandton, 2196',
    phone: '082 512 3280',
    latitude: -26.1579,
    longitude: 28.0565,
    delivery_radius_km: 10,
    is_active: true,
  },
  {
    id: 1007,
    name: 'Canna Collective Kolonnade',
    slug: 'kolonnade',
    address: 'Level 1, Kolonnade Shopping Centre, Sefako Makgatho Dr, Montana Park, Pretoria, 0182',
    phone: '082 512 3894',
    latitude: -25.7277,
    longitude: 28.1743,
    delivery_radius_km: 10,
    is_active: true,
  },
  {
    id: 1008,
    name: 'Canna Collective Cresta',
    slug: 'cresta',
    address: 'Upper level, Cresta Shopping Mall, Weltevreden Rd, Cresta, Randburg, 2194',
    phone: '082 512 3894',
    latitude: -26.1297,
    longitude: 27.9661,
    delivery_radius_km: 10,
    is_active: true,
  },
  {
    id: 1009,
    name: 'Canna Collective Rosebank',
    slug: 'rosebank',
    address: 'THE MEDIAN, 23 CRADOCK AVE, JOHANNESBURG, 2196',
    phone: '082 512 3894',
    latitude: -26.1483,
    longitude: 28.0416,
    delivery_radius_km: 10,
    is_active: true,
  },
  // --- KwaZulu-Natal ---
  {
    id: 1010,
    name: 'Canna Collective Gateway',
    slug: 'gateway',
    address: 'Ground flr, Gateway, 1 Palm Blvd, Umhlanga Ridge, uMhlanga, 4319',
    phone: '082 512 3575',
    latitude: -29.7254,
    longitude: 31.0663,
    delivery_radius_km: 10,
    is_active: true,
  },
  {
    id: 1011,
    name: 'Canna Collective Umhlanga Rocks',
    slug: 'umhlanga-rocks',
    address: '11 MCCAUSLAND CRES, UMHLANGA DURBAN NORTH, 4320',
    phone: '082 512 3844',
    latitude: -29.7278,
    longitude: 31.0849,
    delivery_radius_km: 10,
    is_active: true,
  },
  // --- Western Cape ---
  {
    id: 1012,
    name: 'Canna Collective Sea Point',
    slug: 'sea-point',
    address: 'MOJO MARKET, 30 REGENT RD, SEA POINT, CAPE TOWN, 8005',
    phone: '082 512 4010',
    latitude: -33.9137,
    longitude: 18.4585,
    delivery_radius_km: 10,
    is_active: true,
  },
  {
    id: 1013,
    name: 'Canna Collective Tygervalley',
    slug: 'tygervalley',
    address: 'UPPER LEVEL, BILL BEZUIDENHOUT AVE BELLVILLE, CAPE TOWN, 7530',
    phone: '082 512 4046',
    latitude: -33.8759,
    longitude: 18.5983,
    delivery_radius_km: 10,
    is_active: true,
  },
];

/**
 * Haversine distance in km between two lat/lng points.
 */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Find the nearest local store to a delivery coordinate, returning null if
 * no store is within its delivery radius.
 */
export function findNearestLocalStore(
  latitude: number,
  longitude: number,
): { store: ApiStore; distanceKm: number } | null {
  let best: { store: ApiStore; distanceKm: number } | null = null;
  for (const store of LOCAL_STORES) {
    if (!store.is_active) continue;
    if (store.latitude == null || store.longitude == null) continue;
    const d = haversineKm(latitude, longitude, store.latitude, store.longitude);
    if (d <= store.delivery_radius_km) {
      if (!best || d < best.distanceKm) {
        best = { store, distanceKm: d };
      }
    }
  }
  return best;
}
