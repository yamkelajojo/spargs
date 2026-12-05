#!/usr/bin/env node
/**
 * Generate Spargs app icons / manifest / OG image from brand/assets SVGs.
 * Requires `sharp` (frontend devDependency). Run: npm run icons:sync
 * If sharp is missing, exits with a clear message instead of writing blanks.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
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

function loadSharp() {
  try {
    const require = createRequire(path.join(ROOT, 'frontend/package.json'));
    return require('sharp');
  } catch {
    return null;
  }
}

async function render(sharp, spec) {
  const abs = path.join(ROOT, spec.to);
  mkdirSync(path.dirname(abs), { recursive: true });
  const width = spec.size ?? spec.width;
  const height = spec.size ?? spec.height;
  let pipeline = sharp(readFileSync(spec.from)).resize(width, height, { fit: 'contain' });
  if (spec.background !== 'transparent') {
    pipeline = pipeline.flatten({ background: spec.background });
  }
  await pipeline.png().toFile(abs);
}

async function main() {
  if (!existsSync(MONOGRAM) || !existsSync(STACKED)) {
    console.error('icons:sync: missing brand/assets SVGs. Create brand/assets/spargs-monogram.svg and spargs-primary-stacked.svg first.');
    process.exit(1);
  }
  const sharp = loadSharp();
  if (!sharp) {
    console.error('icons:sync: sharp is not installed. Run: cd frontend && npm install -D sharp');
    process.exit(1);
  }
  for (const spec of ICON_SPECS) await render(sharp, spec);
  console.log(`icons:sync wrote ${ICON_SPECS.length} files`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
