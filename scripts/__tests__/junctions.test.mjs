import test from 'node:test';
import assert from 'node:assert/strict';
import { planJunctions } from '../lib/junctions.mjs';

const root = 'C:/spargs';
const source = 'C:/cannacollective';

test('plans both junctions with the exact Windows command', () => {
  const plan = planJunctions({
    platform: 'win32',
    repoRoot: root,
    sourceRoot: source,
    exists: () => false,
    sourceExists: () => true,
  });
  assert.deepEqual(plan.map((j) => j.name), ['assets/maps', 'valhalla-src']);
  assert.equal(plan[0].action, 'create');
  assert.match(plan[0].command, /mklink \/J/);
});

test('does not recreate an existing junction', () => {
  const plan = planJunctions({
    platform: 'win32',
    repoRoot: root,
    sourceRoot: source,
    exists: () => true,
    sourceExists: () => true,
  });
  assert.ok(plan.every((j) => j.action === 'exists'));
});

test('prints the exact command when the source is missing', () => {
  const plan = planJunctions({
    platform: 'win32',
    repoRoot: root,
    sourceRoot: source,
    exists: () => false,
    sourceExists: () => false,
  });
  assert.equal(plan[0].action, 'manual');
  assert.match(
    plan[0].command,
    /mklink \/J "C:\\spargs\\assets\\maps" "C:\\cannacollective\\assets\\maps"/
  );
});

test('uses a symlink on POSIX', () => {
  const plan = planJunctions({
    platform: 'linux',
    repoRoot: '/spargs',
    sourceRoot: '/cannacollective',
    exists: () => false,
    sourceExists: () => true,
  });
  assert.equal(plan[0].action, 'create');
  assert.match(plan[0].command, /^ln -s /);
});