#!/usr/bin/env node
/**
 * Repository-owned gate oracle. Each named check runs a real command and prints
 * a success-only marker after every assertion passes. Used by GATES.md.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const gate = process.argv[2];
const isWin = process.platform === 'win32';

function run(command, args, cwd) {
  return spawnSync(command, args, {
    cwd: path.join(ROOT, cwd),
    shell: isWin,
    encoding: 'utf8',
  });
}

const checks = {
  'mobile-typecheck': () => run('npx', ['tsc', '--noEmit'], 'mobile'),
  'frontend-typecheck': () => run('npx', ['tsc', '--noEmit'], 'frontend'),
  'backend-tests': () => run('php', ['artisan', 'test'], 'backend'),
  'routing-tests': () => run('php', ['artisan', 'test', 'tests/Unit/RoutingServiceTest.php', 'tests/Feature/RoutingEndpointTest.php'], 'backend'),
  'rider-trail-tests': () => run('php', ['artisan', 'test', 'tests/Feature/RiderLocationTest.php'], 'backend'),
  'frontend-tests': () => run('npm', ['test'], 'frontend'),
  'mobile-tests': () => run('npm', ['test'], 'mobile'),
  'valhalla-service': () => {
    const base = process.env.VALHALLA_BASE_URL || 'http://127.0.0.1:8002';
    const durban = [
      { lat: -29.8587, lon: 31.0218 },
      { lat: -29.8600, lon: 31.0200 },
    ];
    const route = fetch(`${base}/route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locations: durban,
        costing: 'auto',
        units: 'kilometers',
        directions_options: { units: 'kilometers' },
      }),
    }).then(async (r) => {
      if (!r.ok) throw new Error(`route HTTP ${r.status}`);
      const trip = (await r.json()).trip;
      const shape = trip?.legs?.[0]?.shape;
      if (typeof shape !== 'string' || shape.length < 20) throw new Error('route shape missing');
      if (!(trip?.summary?.length > 0) || !(trip?.summary?.time > 0)) throw new Error('route metrics missing');
      return shape;
    });

    const trace = fetch(`${base}/trace_route`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shape: [
          { lat: -29.8587, lon: 31.0218 },
          { lat: -29.8592, lon: 31.0230 },
          { lat: -29.8600, lon: 31.0250 },
        ],
        costing: 'auto',
        shape_match: 'map_snap',
        directions_options: { units: 'kilometers' },
      }),
    }).then(async (r) => {
      if (!r.ok) throw new Error(`trace_route HTTP ${r.status}`);
      const trip = (await r.json()).trip;
      if (typeof trip?.legs?.[0]?.shape !== 'string') throw new Error('trace shape missing');
      if (!(trip?.summary?.length > 0)) throw new Error('trace metrics missing');
    });

    return Promise.all([route, trace]).then(
      () => ({ status: 0, stdout: '', stderr: '' }),
      (error) => ({ status: 1, stdout: '', stderr: String(error) }),
    );
  },
};

const fn = checks[gate];
if (!fn) {
  console.error(`Unknown gate: ${gate}`);
  process.exit(2);
}

const result = fn();
const settle = (r) => {
  if (r && typeof r.then === 'function') return r;
  return Promise.resolve(r);
};

settle(result).then((res) => {
  if (res.error || res.status !== 0) {
    console.error(`[${gate}] failed`, res.error?.message ?? '', res.stderr ?? '', res.stdout ?? '');
    process.exit(1);
  }
  console.log(`${gate} verification passed`);
});
