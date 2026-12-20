#!/usr/bin/env node
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(ROOT, 'frontend/package.json'));
const sharp = require('sharp');

const MONOGRAM = path.join(ROOT, 'brand/assets/spargs-monogram.svg');
const STACKED = path.join(ROOT, 'brand/assets/spargs-primary-stacked.svg');

export const ICON_SPECS = [
  { from: MONOGRAM, to: 'frontend/src/app/icon.png', size: 512, background: '#FFFFFF', inset: 0.70 },
  { from: MONOGRAM, to: 'frontend/src/app/apple-icon.png', size: 180, background: '#FFFFFF' },
  { from: STACKED, to: 'frontend/src/app/opengraph-image.png', width: 1200, height: 630, background: '#FFFFFF' },
  { from: STACKED, to: 'frontend/public/icon.png', size: 512, background: '#FFFFFF' },
  { from: MONOGRAM, to: 'frontend/public/apple-icon.png', size: 180, background: '#FFFFFF' },
  { from: STACKED, to: 'mobile/assets/icon.png', size: 1024, background: '#FFFFFF' },
  // Splash marks are transparent so app.json owns the splash background
  // (light: warm canvas, dark: near-black) and the mark stays legible on both.
  { from: MONOGRAM, to: 'mobile/assets/splash-icon.png', size: 1024, background: 'transparent' },
  { from: MONOGRAM, to: 'mobile/assets/splash-icon-dark.png', size: 1024, background: 'transparent', recolor: { '#00468B': '#FFFFFF' } },
  { from: MONOGRAM, to: 'mobile/assets/android-icon-foreground.png', size: 432, inset: 0.70, background: 'transparent' },
  { from: MONOGRAM, to: 'mobile/assets/android-icon-background.png', size: 432, background: '#FFFFFF', solid: true },
  { from: MONOGRAM, to: 'mobile/assets/android-icon-monochrome.png', size: 432, inset: 0.70, background: 'transparent' },
  { from: MONOGRAM, to: 'mobile/assets/favicon.png', size: 48, background: '#FFFFFF' },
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

  if (spec.inset && spec.background !== 'transparent') {
    const inner = await sharp(spec.from ? readFileSync(spec.from) : null)
      .resize(Math.round(width * spec.inset), Math.round(height * spec.inset), { fit: 'contain', background: spec.background })
      .png().toBuffer();
    await sharp({ create: { width, height, channels: 4, background: spec.background } })
      .composite([{ input: inner, gravity: 'centre' }]).png().toFile(abs);
    return;
  }

  let svg = readFileSync(spec.from);
  if (spec.recolor) {
    let text = svg.toString('utf8');
    for (const [from, to] of Object.entries(spec.recolor)) text = text.split(from).join(to);
    svg = Buffer.from(text);
  }
  if (spec.background === 'transparent') {
    // `fit: contain` defaults to an opaque black letterbox; force a transparent
    // one so the mark keeps its own alpha and the bands stay see-through.
    await sharp(svg)
      .resize(Math.round(width * (spec.inset ?? 1)), Math.round(height * (spec.inset ?? 1)), { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .extend(spec.inset ? { top: Math.floor((height - Math.round(height * spec.inset)) / 2), bottom: Math.ceil((height - Math.round(height * spec.inset)) / 2), left: Math.floor((width - Math.round(width * spec.inset)) / 2), right: Math.ceil((width - Math.round(width * spec.inset)) / 2), background: { r: 0, g: 0, b: 0, alpha: 0 } } : { top: 0, bottom: 0, left: 0, right: 0, background: { r: 0, g: 0, b: 0, alpha: 0 } })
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
  const mark = readFileSync(MONOGRAM, 'utf8').match(/<g>[\s\S]*<\/g>/)?.[0];
  if (!mark) throw new Error('Missing Spargs monogram');
  const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#FFFFFF"/><g transform="translate(6 17) scale(.1857)">${mark}</g></svg>\n`;
  writeFileSync(path.join(ROOT, 'frontend/src/app/icon.svg'), favicon);
  writeFileSync(path.join(ROOT, 'frontend/public/spargs-mark-v2.svg'), favicon);
  console.log(`icons:sync wrote ${ICON_SPECS.length} files`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
