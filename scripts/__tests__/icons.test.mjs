import test from 'node:test';
import assert from 'node:assert/strict';
import { ICON_SPECS, iconPaths } from '../generate-icons.mjs';

test('declares every required icon output', () => {
  const paths = iconPaths();
  for (const rel of [
    'frontend/src/app/icon.png',
    'frontend/src/app/apple-icon.png',
    'frontend/src/app/opengraph-image.png',
    'frontend/public/icon.png',
    'frontend/public/apple-icon.png',
    'mobile/assets/icon.png',
    'mobile/assets/splash-icon.png',
    'mobile/assets/android-icon-foreground.png',
    'mobile/assets/android-icon-background.png',
    'mobile/assets/android-icon-monochrome.png',
    'mobile/assets/favicon.png',
  ]) {
    assert.ok(paths.includes(rel), `missing ${rel}`);
  }
});

test('uses the expected dimensions', () => {
  const byPath = Object.fromEntries(ICON_SPECS.map((s) => [s.to, s]));
  assert.equal(byPath['frontend/src/app/icon.png'].size, 512);
  assert.equal(byPath['frontend/src/app/apple-icon.png'].size, 180);
  assert.equal(byPath['frontend/public/icon.png'].size, 512);
  assert.equal(byPath['frontend/public/apple-icon.png'].size, 180);
  assert.equal(byPath['frontend/src/app/opengraph-image.png'].width, 1200);
  assert.equal(byPath['frontend/src/app/opengraph-image.png'].height, 630);
  assert.equal(byPath['mobile/assets/icon.png'].size, 1024);
  assert.equal(byPath['mobile/assets/android-icon-foreground.png'].size, 432);
});
