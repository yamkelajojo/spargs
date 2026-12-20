import assert from 'node:assert/strict';

const base = (process.env.VALHALLA_BASE_URL || 'http://127.0.0.1:8002').replace(/\/$/, '');
const points = process.env.KOKSTAD_ROUTE_POINTS
  ? JSON.parse(process.env.KOKSTAD_ROUTE_POINTS)
  : [
      { lat: -30.5472, lon: 29.4244 },
      { lat: -30.5465, lon: 29.4260 },
      { lat: -30.5455, lon: 29.4260 },
    ];
assert(Array.isArray(points) && points.length >= 2, 'Provide at least two route points.');

async function request(path, body) {
  const response = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  const trip = (await response.json()).trip;
  assert(typeof trip?.legs?.[0]?.shape === 'string' && trip.legs[0].shape.length > 0, `${path} has no geometry`);
  assert(trip?.summary?.length > 0 && trip?.summary?.time > 0, `${path} has no distance or time`);
}

try {
  await request('/route', { locations: points, costing: 'auto', units: 'kilometers' });
  await request('/trace_route', { shape: points, costing: 'auto', shape_match: 'map_snap' });
  console.log('Kokstad route and trace verified.');
} catch (error) {
  console.error('Kokstad routing verification failed:', error.message);
  process.exitCode = 1;
}
