import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const read = (relativePath: string) => readFileSync(join(ROOT, relativePath), 'utf8');

describe('Spargs web theme', () => {
  it('uses the exact Spargs palette', () => {
    const config = read('tailwind.config.ts');
    for (const hex of ['#00468B', '#002B5C', '#F37021', '#FF8538', '#F8FAFC', '#EDF4FB', '#DDEAF6', '#A8C5DF', '#0A1628']) {
      expect(config).toContain(hex);
    }
  });

  it('has no Canna brand colours or fonts in the theme surfaces', () => {
    for (const relativePath of ['tailwind.config.ts', 'src/app/globals.css', 'src/lib/brand.ts']) {
      const content = read(relativePath);
      for (const stale of ['#254B3B', '#1B3A2D', '#EFE51D', '#8A5B22', '#161614', '#F6F2E9', '#17211D', '#E5EAE1', 'handlee', 'fraunces']) {
        expect(content.toLowerCase()).not.toContain(stale.toLowerCase());
      }
    }
  });

  it('has no Canna hexes in any frontend source file', () => {
    const stale = ['#254B3B', '#1B3A2D', '#EFE51D', '#8A5B22', '#161614', '#F6F2E9', '#17211D', '#E5EAE1'];
    const hits: string[] = [];
    function walk(dir: string) {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
          const content = readFileSync(full, 'utf8');
          for (const hex of stale) {
            if (content.toLowerCase().includes(hex.toLowerCase())) hits.push(`${full.slice(ROOT.length + 1)}: ${hex}`);
          }
        }
      }
    }
    walk(join(ROOT, 'src'));
    expect(hits, `stale Canna hexes in source:\n${hits.join('\n')}`).toEqual([]);
  });

  it('sets Spargs metadata', () => {
    const layout = read('src/app/layout.tsx');
    expect(layout).toContain('Spargs');
    expect(layout).not.toContain('Canna Collective');
    expect(layout).not.toContain('members');
  });
});
