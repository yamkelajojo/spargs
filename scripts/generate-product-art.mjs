import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'frontend/package.json'));
const sharp = require('sharp');
const publicProducts = path.join(root, 'backend/public/products');
const art = {
  'nxiba-heritage-tee': `<path d="M111 39 76 52 37 103 81 128 102 101 98 223 Q160 234 222 223 L218 101 239 128 283 103 244 52 209 39 Q160 57 111 39Z" fill="#24466a" stroke="#17334f" stroke-width="3"/><path d="M111 39 Q160 82 209 39 L195 34 Q160 57 125 34Z" fill="#17334f"/><path d="M105 216 Q160 226 215 216 M78 58 96 91 M242 58 224 91" fill="none" stroke="#426583" stroke-width="3"/>`,
  'nxiba-daily-chino': `<path d="M108 26 Q160 31 212 26 L223 102 205 231 163 231 160 120 151 231 108 231 97 102Z" fill="#b69e7d" stroke="#78684f" stroke-width="3"/><path d="M107 43 Q160 48 213 43 M160 47 160 111 M108 57 128 80 M212 57 192 80 M113 222 149 222 M166 222 203 222" fill="none" stroke="#806e54" stroke-width="3"/><circle cx="164" cy="37" r="3" fill="#65543d"/>`,
  'nxiba-court-sneaker': `<path d="M46 157 Q64 148 87 104 L115 109 140 132 Q158 134 180 147 L237 162 Q268 170 276 191 L270 204 54 204 Q40 194 46 157Z" fill="#f8f9fa" stroke="#687c8d" stroke-width="3"/><path d="M46 185 Q135 194 276 185 L273 204 Q174 214 52 205Z" fill="#d7dfe6" stroke="#687c8d" stroke-width="3"/><path d="M85 106 110 130 143 134 M133 135 121 148 M149 140 136 154 M166 145 151 159 M183 150 167 165 M62 164 Q83 158 100 142 L131 172" fill="none" stroke="#8498a8" stroke-width="4" stroke-linecap="round"/>`,
  'nxiba-canvas-cap': `<path d="M54 160 Q54 78 126 62 Q161 50 192 66 Q230 85 235 145 L213 166 93 178Z" fill="#264a70" stroke="#17334f" stroke-width="3"/><path d="M89 167 Q161 144 234 144 Q279 151 291 170 Q271 191 222 194 Q168 189 122 177Z" fill="#193b60" stroke="#17334f" stroke-width="3"/><path d="M142 62 Q108 101 104 157 M157 61 Q184 91 192 149" fill="none" stroke="#537392" stroke-width="3"/><ellipse cx="151" cy="59" rx="12" ry="5" fill="#17334f"/>`,
};

const mark = readFileSync(path.join(root, 'brand/assets/spargs-monogram.svg'), 'utf8');
const markContent = mark.match(/<g>[\s\S]*<\/g>/)?.[0];
if (!markContent) throw new Error('Missing brand mark');
const placeholder = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><title>Spargs product image unavailable</title><rect width="320" height="240" fill="#EDF4FB"/><g transform="translate(62 70) scale(.7)">${markContent}</g></svg>`;
writeFileSync(path.join(publicProducts, 'product-placeholder.svg'), placeholder);
await sharp(Buffer.from(placeholder)).png().toFile(path.join(publicProducts, 'product-placeholder.png'));
await sharp(Buffer.from(placeholder)).webp({ quality: 90 }).toFile(path.join(publicProducts, 'product-placeholder.webp'));
// A new URL avoids stale browser, Next image-optimizer and device image caches.
copyFileSync(path.join(publicProducts, 'product-placeholder.webp'), path.join(publicProducts, 'product-placeholder-v2.webp'));
const webBrand = path.join(root, 'frontend/public/brand');
mkdirSync(webBrand, { recursive: true });
copyFileSync(path.join(publicProducts, 'product-placeholder-v2.webp'), path.join(webBrand, 'product-placeholder-v2.webp'));
mkdirSync(path.join(publicProducts, 'nxiba'), { recursive: true });
for (const [name, drawing] of Object.entries(art)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><rect width="320" height="240" fill="#f4f7fa"/>${drawing}</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(path.join(publicProducts, 'nxiba', `${name}.png`));
}
console.log('Generated branded placeholder and Nxiba product illustrations.');
