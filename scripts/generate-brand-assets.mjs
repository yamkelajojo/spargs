#!/usr/bin/env node
// Regenerates the static brand SVG assets from brand/geometry.ts so the mark
// on icons, favicons and og images always matches the app's morph source.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BAR_PATHS, MARK_HEIGHT, MARK_WIDTH, S_PATH } from '../brand/geometry.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const NAVY = '#00468B';
const ORANGE = '#F37021';

function markGroup(indent = '    ') {
  const lines = BAR_PATHS.map((d) => `${indent}  <path d="${d}"/>`).join('\n');
  return [
    `${indent}<g fill="${ORANGE}">`,
    lines,
    `${indent}</g>`,
    `${indent}<path fill="${NAVY}" d="${S_PATH}"/>`,
  ].join('\n');
}

const monogram = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MARK_WIDTH} ${MARK_HEIGHT}" role="img" aria-labelledby="title desc">
  <title id="title">Spargs monogram</title>
  <desc id="desc">A sweeping navy S over orange motion lines.</desc>
  <g>
${markGroup('  ')}
  </g>
</svg>
`;

const stacked = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 292" role="img" aria-labelledby="title desc">
  <title id="title">Spargs</title>
  <desc id="desc">Spargs navy S monogram with orange motion lines and serif wordmark.</desc>
  <g transform="translate(60 19)">
${markGroup('  ')}
  </g>
  <text x="200" y="228" fill="${NAVY}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="73" font-weight="800" letter-spacing="-2.7">Spargs</text>
  <path d="M146 255h108" fill="none" stroke="${ORANGE}" stroke-width="1.7"/>
</svg>
`;

writeFileSync(path.join(ROOT, 'brand/assets/spargs-monogram.svg'), monogram);
writeFileSync(path.join(ROOT, 'brand/assets/spargs-primary-stacked.svg'), stacked);
console.log('brand assets regenerated from geometry');
