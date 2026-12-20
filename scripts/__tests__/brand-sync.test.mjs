import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBrandDrift, computeBrandOutputs, formatBrandDrift } from '../sync-brand.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = (relativePath) => readFileSync(path.join(ROOT, relativePath), 'utf8');

test('tokens carry the exact Spargs palette', () => {
  const tokens = source('brand/tokens.ts');
  for (const hex of ['#00468B', '#002B5C', '#F37021', '#FF8538', '#F8FAFC', '#EDF4FB', '#DDEAF6', '#A8C5DF', '#0A1628']) {
    assert.ok(tokens.includes(hex), `missing ${hex}`);
  }
});

test('tone map has no fuel prepayment language', () => {
  const tokens = source('brand/tokens.ts');
  assert.doesNotMatch(tokens, /prepay|pre-pay|authorised/i);
});

test('all seven brand states have morph targets', () => {
  const morphs = source('brand/morphs.ts');
  for (const state of ['idle', 'nxiba', 'fuel', 'loading', 'success', 'error']) {
    assert.match(morphs, new RegExp(`\\b${state}\\s*:`), `missing ${state}`);
  }
});

test('brand:check passes when generated files match the source', () => {
  assert.deepEqual(checkBrandDrift(), []);
});

test('brand:check names every stale generated file', () => {
  const outputs = computeBrandOutputs();
  const drift = checkBrandDrift(outputs, () => 'stale contents');
  assert.equal(drift.length, outputs.length);
  const report = formatBrandDrift(drift);
  for (const { to } of outputs) assert.ok(report.includes(to), `report missing ${to}`);
});
