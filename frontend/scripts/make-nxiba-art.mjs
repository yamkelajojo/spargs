// Builds the Nxiba clothing illustrations as flat SVGs, rasterised to PNG with
// sharp into the API's public media folder. One file per variant group slug,
// matching what NxibaProductSeeder looks up. Re-run after adding a garment.
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, '../../backend/public/products/nxiba');
fs.mkdirSync(outDir, { recursive: true });

const BG = '#F8FAFC';
const frame = (inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <rect width="400" height="300" fill="${BG}"/>
  ${inner}
</svg>`;

// Shared palette, matching the existing four illustrations.
const C = {
  navy: '#1E3A5F', navyDark: '#152C49',
  stone: '#B59E79', stoneDark: '#977F5C',
  white: '#FFFFFF', whiteDark: '#CBD5E1',
  khaki: '#A38B62', khakiDark: '#846F4C',
  indigo: '#2E4A6B', indigoDark: '#223A54',
  grey: '#94A3B8', greyDark: '#64748B',
  orange: '#C4510F',
  black: '#1F2937', blackDark: '#111827',
  canvas: '#E8DFC8', canvasDark: '#C9BC9D',
  accent: '#E2E8F0',
};

const stroke = (fill, outline, w = 3) => `fill="${fill}" stroke="${outline}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

const art = {
  // Tops
  'nxiba-classic-hoodie': frame(`
    <path d="M170 58 Q200 40 230 58 L238 98 Q200 112 162 98 Z" ${stroke(C.navy, C.navyDark)}/>
    <path d="M150 92 L150 216 Q200 230 250 216 L250 92 Q200 112 150 92 Z" ${stroke(C.navy, C.navyDark)}/>
    <path d="M150 92 L114 126 L136 152 L154 132 Z" ${stroke(C.navy, C.navyDark)}/>
    <path d="M250 92 L286 126 L264 152 L246 132 Z" ${stroke(C.navy, C.navyDark)}/>
    <ellipse cx="200" cy="99" rx="27" ry="11" fill="${C.navyDark}"/>
    <path d="M168 170 L232 170 L232 208 Q200 218 168 208 Z" ${stroke(C.navy, C.navyDark, 2.5)}/>
    <line x1="191" y1="108" x2="191" y2="128" stroke="${C.accent}" stroke-width="3" stroke-linecap="round"/>
    <line x1="209" y1="108" x2="209" y2="128" stroke="${C.accent}" stroke-width="3" stroke-linecap="round"/>
    <path d="M150 216 L250 216" stroke="${C.navyDark}" stroke-width="6"/>
  `),
  'nxiba-pique-polo': frame(`
    <path d="M150 90 L150 218 Q200 230 250 218 L250 90 Q200 110 150 90 Z" ${stroke(C.white, '#94A3B8')}/>
    <path d="M150 90 L116 120 L136 146 L152 128 Z" ${stroke(C.white, '#94A3B8')}/>
    <path d="M250 90 L284 120 L264 146 L248 128 Z" ${stroke(C.white, '#94A3B8')}/>
    <ellipse cx="200" cy="94" rx="24" ry="10" fill="#EEF2F7" stroke="#94A3B8" stroke-width="3"/>
    <path d="M182 90 L200 114 L218 90 L212 86 L200 98 L188 86 Z" fill="${C.white}" stroke="#94A3B8" stroke-width="3" stroke-linejoin="round"/>
    <line x1="200" y1="114" x2="200" y2="152" stroke="#94A3B8" stroke-width="2.5"/>
    <circle cx="200" cy="126" r="2.4" fill="${C.navy}"/>
    <circle cx="200" cy="140" r="2.4" fill="${C.navy}"/>
    <path d="M150 214 L250 214" stroke="#94A3B8" stroke-width="5"/>
  `),
  'nxiba-linen-shirt': frame(`
    <path d="M152 88 L152 220 Q200 232 248 220 L248 88 Q200 108 152 88 Z" ${stroke(C.stone, C.stoneDark)}/>
    <path d="M152 88 L122 118 L122 196 L142 198 L146 122 Z" ${stroke(C.stone, C.stoneDark)}/>
    <path d="M248 88 L278 118 L278 196 L258 198 L254 122 Z" ${stroke(C.stone, C.stoneDark)}/>
    <ellipse cx="200" cy="92" rx="23" ry="9" fill="${BG}" stroke="${C.stoneDark}" stroke-width="3"/>
    <path d="M184 88 L200 106 L216 88" fill="${C.stone}" stroke="${C.stoneDark}" stroke-width="3" stroke-linejoin="round"/>
    <line x1="200" y1="106" x2="200" y2="224" stroke="${C.stoneDark}" stroke-width="2"/>
    <circle cx="200" cy="124" r="2.2" fill="${C.stoneDark}"/>
    <circle cx="200" cy="148" r="2.2" fill="${C.stoneDark}"/>
    <circle cx="200" cy="172" r="2.2" fill="${C.stoneDark}"/>
    <circle cx="200" cy="196" r="2.2" fill="${C.stoneDark}"/>
    <path d="M164 120 L164 128 M236 120 L236 128" stroke="${C.stoneDark}" stroke-width="2"/>
  `),
  'nxiba-varsity-jacket': frame(`
    <path d="M150 92 L150 218 Q200 228 250 218 L250 92 Q200 112 150 92 Z" ${stroke(C.navy, C.navyDark)}/>
    <path d="M150 92 L112 130 L134 158 L154 134 Z" ${stroke(C.accent, C.whiteDark)}/>
    <path d="M250 92 L288 130 L266 158 L246 134 Z" ${stroke(C.accent, C.whiteDark)}/>
    <path d="M178 88 Q200 102 222 88 Q200 116 178 88 Z" fill="${C.accent}" stroke="${C.whiteDark}" stroke-width="3"/>
    <line x1="200" y1="112" x2="200" y2="216" stroke="${C.navyDark}" stroke-width="3"/>
    <circle cx="200" cy="126" r="3" fill="${C.accent}"/>
    <circle cx="200" cy="152" r="3" fill="${C.accent}"/>
    <circle cx="200" cy="178" r="3" fill="${C.accent}"/>
    <path d="M150 206 L250 206" stroke="${C.accent}" stroke-width="8"/>
    <path d="M140 150 L162 150 M238 150 L260 150" stroke="${C.accent}" stroke-width="6"/>
  `),

  // Bottoms
  'nxiba-denim-jeans': frame(`
    <path d="M158 62 L242 62 L238 252 L210 252 L202 152 L198 152 L190 252 L162 252 Z" ${stroke(C.indigo, C.indigoDark)}/>
    <path d="M158 78 L242 78" stroke="${C.indigoDark}" stroke-width="3"/>
    <circle cx="200" cy="70" r="3" fill="${C.accent}"/>
    <path d="M166 66 L178 82 M234 66 L222 82" stroke="${C.indigoDark}" stroke-width="2"/>
    <path d="M170 92 Q182 104 194 92" fill="none" stroke="${C.indigoDark}" stroke-width="2"/>
    <path d="M230 92 Q218 104 206 92" fill="none" stroke="${C.indigoDark}" stroke-width="2"/>
    <path d="M162 250 L190 250 M210 250 L238 250" stroke="${C.indigoDark}" stroke-width="4"/>
  `),
  'nxiba-cargo-shorts': frame(`
    <path d="M152 78 L248 78 L244 210 L208 210 L202 148 L198 148 L192 210 L156 210 Z" ${stroke(C.khaki, C.khakiDark)}/>
    <path d="M152 94 L248 94" stroke="${C.khakiDark}" stroke-width="3"/>
    <circle cx="200" cy="86" r="3" fill="${C.accent}"/>
    <path d="M160 120 L186 120 L186 150 L160 150 Z" ${stroke(C.khaki, C.khakiDark, 2.5)}/>
    <path d="M240 120 L214 120 L214 150 L240 150 Z" ${stroke(C.khaki, C.khakiDark, 2.5)}/>
    <path d="M160 130 L186 130 M214 130 L240 130" stroke="${C.khakiDark}" stroke-width="2"/>
    <path d="M156 208 L192 208 M208 208 L244 208" stroke="${C.khakiDark}" stroke-width="4"/>
  `),
  'nxiba-track-pants': frame(`
    <path d="M158 66 L242 66 L238 252 L210 252 L202 154 L198 154 L190 252 L162 252 Z" ${stroke(C.navy, C.navyDark)}/>
    <path d="M158 82 L242 82" stroke="${C.navyDark}" stroke-width="6"/>
    <path d="M158 84 L188 84 M212 84 L242 84" stroke="${C.accent}" stroke-width="3"/>
    <path d="M164 100 L176 248" stroke="${C.accent}" stroke-width="4"/>
    <path d="M236 100 L224 248" stroke="${C.accent}" stroke-width="4"/>
    <path d="M162 250 L190 250 M210 250 L238 250" stroke="${C.navyDark}" stroke-width="5"/>
    <circle cx="176" cy="92" x="0" r="0" fill="none"/>
    <path d="M194 92 L194 108 M206 92 L206 108" stroke="${C.accent}" stroke-width="3"/>
  `),

  // Footwear
  'nxiba-trail-runner': frame(`
    <path d="M104 194 Q108 170 132 158 L190 136 Q214 128 232 138 Q262 152 282 172 Q298 186 300 194 Z" ${stroke(C.grey, C.greyDark)}/>
    <path d="M232 138 Q248 132 258 144 L268 164 L250 170 Z" fill="#7C8DA3" stroke="${C.greyDark}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M162 160 L188 150 M168 172 L194 162 M174 184 L200 174" stroke="#F1F5F9" stroke-width="4" stroke-linecap="round"/>
    <path d="M96 194 L302 194 Q310 194 310 202 L310 210 Q200 222 94 212 L94 200 Q94 194 96 194 Z" ${stroke(C.orange, '#9A3D0A')}/>
    <path d="M108 190 Q124 178 144 172" stroke="${C.orange}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M240 196 L296 196" stroke="#9A3D0A" stroke-width="2" stroke-linecap="round"/>
  `),
  'nxiba-slip-on-sandal': frame(`
    <rect x="122" y="92" width="156" height="124" rx="48" ${stroke(C.black, C.blackDark)}/>
    <rect x="132" y="102" width="136" height="104" rx="40" fill="#334155"/>
    <path d="M126 128 Q200 106 274 128 L274 170 Q200 150 126 170 Z" fill="#1F2937" stroke="${C.blackDark}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M138 140 Q200 122 262 140" fill="none" stroke="${C.accent}" stroke-width="3"/>
    <path d="M138 158 Q200 142 262 158" fill="none" stroke="#475569" stroke-width="2"/>
  `),

  // Accessories
  'nxiba-knit-beanie': frame(`
    <path d="M136 150 Q136 84 200 76 Q264 84 264 150 Z" ${stroke(C.navy, C.navyDark)}/>
    <path d="M136 150 L264 150 L264 178 Q200 190 136 178 Z" ${stroke(C.navy, C.navyDark)}/>
    <path d="M144 162 L256 162 M144 172 L256 172" stroke="${C.navyDark}" stroke-width="2"/>
    <path d="M164 92 L164 148 M184 84 L184 148 M204 80 L204 148 M224 82 L224 148 M244 90 L244 148" stroke="${C.navyDark}" stroke-width="2"/>
  `),
  'nxiba-crew-socks': frame(`
    <path d="M136 88 L172 88 L172 170 Q172 196 148 198 Q124 200 122 180 Q120 164 136 158 Z" ${stroke(C.white, C.whiteDark)}/>
    <path d="M196 88 L232 88 L232 170 Q232 196 208 198 Q184 200 182 180 Q180 164 196 158 Z" ${stroke(C.white, C.whiteDark)}/>
    <path d="M136 104 L172 104 M196 104 L232 104" stroke="${C.navy}" stroke-width="8"/>
    <path d="M136 118 L172 118 M196 118 L232 118" stroke="${C.navy}" stroke-width="3"/>
    <path d="M129 176 Q136 182 146 180 M189 176 Q196 182 206 180" fill="none" stroke="${C.whiteDark}" stroke-width="2.5"/>
  `),
  'nxiba-canvas-tote': frame(`
    <path d="M132 120 L268 120 L258 244 Q200 254 142 244 Z" ${stroke(C.canvas, C.canvasDark)}/>
    <path d="M156 120 Q156 64 200 64 Q244 64 244 120" fill="none" stroke="${C.navy}" stroke-width="8" stroke-linecap="round"/>
    <path d="M138 132 L262 132" stroke="${C.canvasDark}" stroke-width="2"/>
    <path d="M170 168 L230 168 L230 208 L170 208 Z" fill="none" stroke="${C.canvasDark}" stroke-width="2.5"/>
    <path d="M186 188 L214 188" stroke="${C.navy}" stroke-width="4"/>
  `),
};

const done = [];
for (const [slug, svg] of Object.entries(art)) {
  const file = path.join(outDir, `${slug}.png`);
  await sharp(Buffer.from(svg)).png().toFile(file);
  done.push(`${slug}.png`);
}
console.log(`Wrote ${done.length} illustrations to ${outDir}:\n  ` + done.join('\n  '));
