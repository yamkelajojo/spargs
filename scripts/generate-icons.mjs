#!/usr/bin/env node
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(ROOT, 'frontend/package.json'));
const sharp = require('sharp');

const MONOGRAM = path.join(ROOT, 'brand/assets/spargs-monogram.svg');
const STACKED = path.join(ROOT, 'brand/assets/spargs-primary-stacked.svg');

export const ICON_SPECS = [
  { from: STACKED, to: 'frontend/src/app/icon.png', size: 512, background: '#002B5C' },
  { from: MONOGRAM, to: 'frontend/src/app/apple-icon.png', size: 180, background: '#002B5C' },
  { from: STACKED, to: 'frontend/src/app/opengraph-image.png', width: 1200, height: 630, background: '#002B5C' },
  { from: STACKED, to: 'frontend/public/icon.png', size: 512, background: '#002B5C' },
  { from: MONOGRAM, to: 'frontend/public/apple-icon.png', size: 180, background: '#002B5C' },
  { from: STACKED, to: 'mobile/assets/icon.png', size: 1024, background: '#002B5C' },
  { from: MONOGRAM, to: 'mobile/assets/splash-icon.png', size: 1024, background: '#F8FAFC' },
  { from: MONOGRAM, to: 'mobile/assets/android-icon-foreground.png', size: 432, background: 'transparent' },
  { from: MONOGRAM, to: 'mobile/assets/android-icon-background.png', size: 432, background: '#002B5C', solid: true },
  { from: MONOGRAM, to: 'mobile/assets/android-icon-monochrome.png', size: 432, background: 'transparent' },
  { from: MONOGRAM, to: 'mobile/assets/favicon.png', size: 48, background: '#002B5C' },
];

export function iconPaths() {
  return ICON_SPECS.map((s) => s.to);
}

async function render(spec) {
  const abs = path.join(ROOT, spec.to);
  mkdirSync(path.dirname(abs), { recursive: true });
  const width = spec.size ?? spec.width;
  const height = spec.size ?? spec.height;

  // A genuinely solid canvas (e.g. the Android adaptive-icon background layer,
  // which must carry no mark at all).
  if (spec.solid) {
    await sharp({ create: { width, height, channels: 4, background: spec.background } })
      .png()
      .toFile(abs);
    return;
  }

  const svg = readFileSync(spec.from);
  if (spec.background === 'transparent') {
    // `fit: contain` defaults to an opaque black letterbox; force a transparent
    // one so the mark keeps its own alpha and the bands stay see-through.
    await sharp(svg)
      .resize(width, height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(abs);
    return;
  }

  // Composite the mark onto the solid background BEFORE resizing. sharp applies
  // resize ahead of flatten internally, so flattening first and resizing second
  // would leave the contain-letterbox bands black instead of the brand colour.
  const flattened = await sharp(svg).flatten({ background: spec.background }).png().toBuffer();
  await sharp(flattened).resize(width, height, { fit: 'contain', background: spec.background }).png().toFile(abs);
}

async function main() {
  for (const spec of ICON_SPECS) await render(spec);
  console.log(`icons:sync wrote ${ICON_SPECS.length} files`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
