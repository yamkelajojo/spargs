import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJson = (rel) => JSON.parse(readFileSync(path.join(ROOT, rel), 'utf8'));

test('root package is spargs', () => {
  assert.equal(readJson('package.json').name, 'spargs');
});

test('frontend package is spargs-frontend', () => {
  assert.equal(readJson('frontend/package.json').name, 'spargs-frontend');
});

test('mobile package is spargs-mobile', () => {
  assert.equal(readJson('mobile/package.json').name, 'spargs-mobile');
});

test('backend app name is Spargs', () => {
  const env = readFileSync(path.join(ROOT, 'backend/.env.example'), 'utf8');
  assert.match(env, /^APP_NAME=Spargs$/m);
});

test('mobile identity is Spargs, not Canna', () => {
  const app = readJson('mobile/app.json').expo;
  assert.equal(app.name, 'Spargs');
  assert.equal(app.slug, 'spargs-mobile');
  assert.equal(app.scheme, 'spargs');
  assert.equal(app.ios.bundleIdentifier, 'za.co.spargs.mobile');
  assert.equal(app.android.package, 'za.co.spargs.mobile');
  assert.doesNotMatch(JSON.stringify(app), /cannacollective|Canna Collective/i);
});