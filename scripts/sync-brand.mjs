#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HEADER = '// GENERATED from brand/. Do not edit. Run `npm run brand:sync`.\n';
const COPIES = ['tokens.ts', 'geometry.ts', 'morphs.ts', 'morphQueue.ts', 'departments.ts', 'index.ts'];

function brandCss(tokensSource) {
  const pick = (name) => {
    const match = tokensSource.match(new RegExp(`${name}:\\s*"(#[0-9A-Fa-f]{6})"`));
    if (!match) throw new Error(`token ${name} not found`);
    return match[1];
  };
  return `:root {
  --color-primary: ${pick('primary')};
  --color-primary-dark: ${pick('midnight')};
  --color-primary-light: ${pick('paleBlue')};
  --color-accent: ${pick('orange')};
  --color-accent-highlight: ${pick('orangeHighlight')};
  --color-surface: ${pick('paper')};
  --color-powder: ${pick('powder')};
  --color-pale-blue: ${pick('paleBlue')};
  --color-mist: ${pick('mist')};
  --color-ink: ${pick('darkSurface')};
  --color-border: ${pick('paleBlue')};
  --color-success: ${pick('success')};
  --color-warning: ${pick('warning')};
  --color-error: ${pick('error')};
}
`;
}

export function computeBrandOutputs() {
  const tokensSource = readFileSync(path.join(ROOT, 'brand/tokens.ts'), 'utf8');
  const outputs = [];
  for (const app of ['frontend', 'mobile']) {
    for (const file of COPIES) {
      outputs.push({
        from: `brand/${file}`,
        to: `${app}/src/brand/${file}`,
        content: HEADER + readFileSync(path.join(ROOT, 'brand', file), 'utf8'),
      });
    }
  }
  outputs.push({
    from: 'brand/tokens.ts',
    to: 'frontend/src/app/brand.css',
    content: `/* GENERATED from brand/tokens.ts. Run \`npm run brand:sync\`. */\n${brandCss(tokensSource)}`,
  });
  return outputs;
}

export function checkBrandDrift(
  outputs = computeBrandOutputs(),
  read = (absolutePath) => (existsSync(absolutePath) ? readFileSync(absolutePath, 'utf8') : null),
) {
  return outputs.filter(({ to, content }) => read(path.join(ROOT, to)) !== content);
}

export function formatBrandDrift(drift) {
  return ['Brand drift detected. Run `npm run brand:sync`:', ...drift.map(({ to }) => `  ${to}`)].join('\n');
}

function main() {
  const check = process.argv.includes('--check');
  const outputs = computeBrandOutputs();
  if (check) {
    const drift = checkBrandDrift(outputs);
    if (drift.length) {
      console.error(formatBrandDrift(drift));
      process.exit(1);
    }
    console.log(`brand:check ok (${outputs.length} files)`);
    return;
  }
  for (const { to, content } of outputs) {
    const absolutePath = path.join(ROOT, to);
    mkdirSync(path.dirname(absolutePath), { recursive: true });
    writeFileSync(absolutePath, content);
  }
  console.log(`brand:sync wrote ${outputs.length} files`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
