import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Shipped source only: the code a reader of the web app, mobile app or API sees.
const SCAN_DIRS = ['frontend/src', 'mobile/src', 'backend/app', 'backend/database'];
const SCAN_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.php', '.json', '.css']);
const SKIP_PARTS = [/[/\\]__tests__[/\\]/, /[/\\]tests[/\\]/, /[/\\]__mocks__[/\\]/, /[/\\]node_modules[/\\]/];

// Ledger ruling (spargs-rebrand-fix-ledger.md): retired cannabis seeders are
// unreachable legacy code tracked as deferred cleanup, not an active defect.
// ProductSeeder is the only one no longer called by DatabaseSeeder.
const RETIRED_FILES = new Set(['backend/database/seeders/ProductSeeder.php']);

// Any of these in shipped code means the product still reads as Canna Collective.
const FORBIDDEN = [
  { id: 'brand name', pattern: /Canna Collective/i },
  { id: 'cannacollective domain', pattern: /cannacollective\.(club|co\.za|com)/i },
  { id: 'cannacollective scheme', pattern: /cannacollective:\/\//i },
  { id: 'cannacollective bundle id', pattern: /com\.cannacollective/i },
  { id: 'cannacollective app listing', pattern: /apps\.apple\.com\/app\/cannacollective/i },
];

/**
 * Remove comments before scanning so internal commentary stays exempt (ledger
 * task 6 accepted internal comments and test fixtures) while string literals
 * and JSX text — what actually reaches a reader — are still checked. `//` is
 * only treated as a comment when it is not part of a `://` URL or prefix.
 */
function stripComments(text) {
  return text
    // Preserve the newline count so reported line numbers stay accurate.
    .replace(/\/\*[\s\S]*?\*\//g, (block) => '\n'.repeat((block.match(/\n/g) ?? []).length))
    .replace(/(?<!:)\/\/[^\n]*/g, '');
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const rel = path.relative(ROOT, full).replaceAll('\\', '/');
    if (SKIP_PARTS.some((re) => re.test(rel))) continue;
    if (statSync(full).isDirectory()) {
      walk(full, out);
    } else if (SCAN_EXTS.has(path.extname(entry))) {
      out.push(full);
    }
  }
  return out;
}

test('no shipped copy still reads as Canna Collective', () => {
  const offenders = [];
  for (const dir of SCAN_DIRS) {
    let files;
    try {
      files = walk(path.join(ROOT, dir));
    } catch {
      continue; // directory not present in this checkout
    }
    for (const file of files) {
      const rel = path.relative(ROOT, file).replaceAll('\\', '/');
      if (RETIRED_FILES.has(rel)) continue;
      const lines = stripComments(readFileSync(file, 'utf8')).split('\n');
      lines.forEach((line, index) => {
        for (const { id, pattern } of FORBIDDEN) {
          if (pattern.test(line)) {
            offenders.push(`${rel}:${index + 1}: ${id}: ${line.trim().slice(0, 120)}`);
          }
        }
      });
    }
  }
  assert.deepEqual(offenders, [], `Canna branding still ships:\n${offenders.join('\n')}`);
});

test('the deep-link scheme matches the one the app registers', () => {
  const app = JSON.parse(readFileSync(path.join(ROOT, 'mobile/app.json'), 'utf8'));
  assert.equal(app.expo.scheme, 'spargs');

  const linking = readFileSync(path.join(ROOT, 'mobile/src/navigation/linking.ts'), 'utf8');
  assert.match(linking, /spargs:\/\//, 'linking must listen on the registered scheme');
  assert.doesNotMatch(linking, /cannacollective/i, 'linking must not listen on the retired scheme');
});
