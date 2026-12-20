# Spargs Phase 0 + Phase 1 — Scaffold and Brand Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up `2026/spargs` as a fresh copy of the `cannacollective` working tree with the Spargs identity, and replace the Canna visual system on web and native with the Spargs tokens, logo, states, loaders and motion gating.

**Architecture:** Copy the working tree (never the git history), share `assets/maps` and `valhalla-src` through Windows directory junctions, and keep all code paths repo-relative. Make `brand/` at the repo root the single source of truth; a sync script emits typed copies and CSS custom properties into `frontend` and `mobile` and a `brand:check` gate fails on drift. Web consumes `motion` + `d3-interpolate-path`; mobile consumes `react-native-svg`, `react-native-reanimated` 4 and the same path interpolator.

**Tech Stack:** Laravel 12 (PHP 8.2+), Next.js 15 App Router (React 19, Tailwind 4, `motion`, `d3-interpolate-path`), Expo SDK 58 (React Native, Reanimated 4, `react-native-svg`, `d3-interpolate-path`), Node 20.19+ scripts (the mobile `engines` floor), SQLite, Sanctum.

**Spec:** `docs/superpowers/specs/2026-12-05-spargs-multiservice-design.md`

**Scope:** This plan covers **Phase 0 (Scaffold)** and **Phase 1 (Brand foundation)** only. Domain models, service-scoped carts/orders, payments, storefronts, Kokstad routing and admin/data work get their own plans. Where this plan touches Canna-only entry surfaces (the age gate), it removes them; the remaining membership copy and service content are Phase 2/3 work.

## Global Constraints

- Source working tree: `C:\Users\Acer\Documents\Software\2026\cannacollective`. Never copy `.git`; the new repo gets a fresh history.
- Target repo: `C:\Users\Acer\Documents\Software\2026\spargs`.
- Map data is shared, never duplicated: `spargs/assets/maps` and `spargs/valhalla-src` are directory junctions to the `cannacollective` copies (`assets/maps` is 3,455.8 MB; `valhalla-src` is 217.2 MB). Both stay gitignored; all code keeps repo-relative paths.
- Stack is fixed: Laravel API in `backend`, Next.js App Router in `frontend`, Expo SDK 58 in `mobile`, SQLite by default, Sanctum auth, root Node scripts.
- Brand palette is exactly: navy `#00468B`, midnight `#002B5C`, sunrise orange `#F37021`, highlight `#FF8538`, paper `#F8FAFC`, powder `#EDF4FB`, pale blue `#DDEAF6`, mist `#A8C5DF`, dark surface `#0A1628`, success `#0D9488`, warning `#B45309`, error `#DC2626`.
- **Inter** is the UI typeface on web and native. The Spargs wordmark stays the drawn logo artwork, never text set in Inter.
- No 3D, WebGL, GLB export or shader ribbon in the product. The brand studio keeps those.
- No GSAP. Use `motion` on web and Reanimated 4 on native; add only `d3-interpolate-path` for SVG path interpolation.
- No cannabis-specific behaviour or copy in customer-facing surfaces: no age gate, no membership gate, no cannabinoid fields, no leaf motifs.
- Placeholder product/checkstar data is never public; it is flagged `data_source=placeholder` and blocked from production builds. This plan does not import it.
- Test gates: root `npm test`, `npm run typecheck`, `npm run build`; brand drift gate `npm run brand:check`.
- Commit after every task. Conventional commit messages, one concern per commit.

## Review Focus

These are the input classes and failure modes the spec implies that task tests must pin. Each line names the owning task.

1. **Fresh clone on a machine that does not have `cannacollective`** — setup must print the exact junction command instead of crashing or silently building without maps. Pinned in Task 3 (`scripts/__tests__/junctions.test.mjs`).
2. **A generated brand file edited in only one app** — `npm run brand:check` must name the stale file and exit non-zero. Pinned in Task 5 (`scripts/__tests__/brand-sync.test.mjs`).
3. **`prefers-reduced-motion: reduce`** — logo, shimmer, progress and fly-to-cart must not animate, and status text must still be announced. Pinned in Tasks 7, 8, 9 and 11.
4. **Low-end device (`hardwareConcurrency <= 4` or `deviceMemory <= 4`)** — logo motion, shimmer and fly-to-cart are disabled, the vector mark still renders, and `pixelRatioCap` drops. Pinned in Tasks 7 and 9. Native has no equivalent capability signals in Expo SDK 58 without adding `expo-device`; the mobile gate therefore keys on `prefers-reduced-motion` only in this phase, and low-end native degradation is explicitly deferred to the Phase 6 polish plan.
5. **Screen reader on a decorative logo versus a live loader** — a decorative mark is hidden from assistive tech; a status loader announces once through `role="status"`; a labelled mark exposes `role="img"` with an accessible name. Pinned in Tasks 8, 9 and 11.

---

## Phase 0 — Scaffold

### Task 1: Copy the working tree, share map data, and initialise git

**Files:**
- Create: the `2026/spargs` working tree (copy of `2026/cannacollective`, excluding build output and the large map payloads)
- Create: junctions `assets/maps` and `valhalla-src`
- Modify: `.gitignore`
- Preserve: `docs/superpowers/specs/2026-12-05-spargs-multiservice-design.md`

**Interfaces:**
- Consumes: the source working tree, including uncommitted map/Valhalla/mobile wiring on `feat/rustgis-tooling`.
- Produces: a buildable tree at `C:\Users\Acer\Documents\Software\2026\spargs` with a fresh git history and repo-relative map paths.

- [ ] **Step 1: Confirm the source and target**

Run:
```powershell
Test-Path "C:\Users\Acer\Documents\Software\2026\cannacollective\backend"
Test-Path "C:\Users\Acer\Documents\Software\2026\spargs\docs\superpowers\specs\2026-12-05-spargs-multiservice-design.md"
```
Expected: `True` for both. The target must still contain the design doc after the copy.

- [ ] **Step 2: Copy the working tree with exclusions**

Run from `C:\Users\Acer\Documents\Software\2026`:
```powershell
robocopy "C:\Users\Acer\Documents\Software\2026\cannacollective" "C:\Users\Acer\Documents\Software\2026\spargs" /E /NFL /NDL /NJH /NJS /NP `
  /XD .git node_modules backend\vendor .next dist build coverage .expo .impeccable .unlazy .superpowers __pycache__ graphify-out test-results playwright-report "assets\maps" "valhalla-src" "mobile\android" "mobile\ios" `
  /XF .env .env.local .env.production .env.development "*.sqlite" "*.sqlite-journal" "*.log" "*.err" "*.out" "*.tsbuildinfo" homepage-evidence.png canna-collective-design-system-foundation.md canna-collective-logo.svg canna-collective-palette-study.html cannacollective.md potential-min-bg-colors.md
```
Expected: robocopy exits `0`–`7`. Exit `8` or higher is a failure. `mobile/android` and `mobile/ios` are deliberately excluded: `git ls-files mobile/android mobile/ios` is empty in the source, so they are local generated output, not part of the working tree.

- [ ] **Step 3: Verify the copy is clean**

Run:
```powershell
Get-ChildItem "C:\Users\Acer\Documents\Software\2026\spargs" -Force | Select-Object Name
Test-Path "C:\Users\Acer\Documents\Software\2026\spargs\node_modules"
Test-Path "C:\Users\Acer\Documents\Software\2026\spargs\mobile\android"
Test-Path "C:\Users\Acer\Documents\Software\2026\spargs\backend\vendor"
Test-Path "C:\Users\Acer\Documents\Software\2026\spargs\vendor\ferrostar"
Test-Path "C:\Users\Acer\Documents\Software\2026\spargs\docs\superpowers\specs\2026-12-05-spargs-multiservice-design.md"
```
Expected: `backend`, `frontend`, `mobile`, `scripts`, `docs`, `assets`, root config files and `.github` are present; `node_modules`, `mobile/android` and `backend/vendor` are `False`; the design doc and `vendor/ferrostar` are `True` (the mobile app depends on `file:../vendor/ferrostar/*.tgz`).

- [ ] **Step 4: Create the shared map junctions**

Run:
```powershell
New-Item -ItemType Directory -Force "C:\Users\Acer\Documents\Software\2026\spargs\assets" | Out-Null
cmd /c mklink /J "C:\Users\Acer\Documents\Software\2026\spargs\assets\maps" "C:\Users\Acer\Documents\Software\2026\cannacollective\assets\maps"
cmd /c mklink /J "C:\Users\Acer\Documents\Software\2026\spargs\valhalla-src" "C:\Users\Acer\Documents\Software\2026\cannacollective\valhalla-src"
```
Expected: `Junction created for ...`.

- [ ] **Step 5: Verify both junctions point at the source**

Run:
```powershell
Get-Item "C:\Users\Acer\Documents\Software\2026\spargs\assets\maps" | Select-Object LinkType,Target
Get-Item "C:\Users\Acer\Documents\Software\2026\spargs\valhalla-src" | Select-Object LinkType,Target
```
Expected: `LinkType` is `Junction` and both `Target` values point inside `2026\cannacollective`.

- [ ] **Step 6: Add the shared-map ignores**

Append to `spargs/.gitignore`:
```gitignore
# Shared map data (directory junctions, never duplicate or commit)
assets/maps/
valhalla-src/

# Local backend database
backend/database/database.sqlite
```

- [ ] **Step 7: Initialise the fresh history and commit the scaffold**

Run:
```powershell
cd "C:\Users\Acer\Documents\Software\2026\spargs"
git init
git add -A
git commit -m "chore: scaffold spargs from cannacollective working tree"
```
Expected: commit succeeds. Run `git ls-files | Select-String "assets/maps|valhalla-src"`; expected: no output.

---

### Task 2: Rename the repository identity and gate it with a test

**Files:**
- Create: `scripts/__tests__/identity.test.mjs`
- Create: `scripts/test-all.mjs` change to run repo script tests
- Modify: `package.json`
- Modify: `frontend/package.json`
- Modify: `mobile/package.json`
- Modify: `backend/.env.example`
- Modify: `mobile/app.json`

**Interfaces:**
- Consumes: the copied scaffold from Task 1.
- Produces: package/app identity `spargs`, `spargs-frontend`, `spargs-mobile`, `Spargs`, `spargs-mobile`, `spargs`, `za.co.spargs.mobile`; a repeatable `node --test` identity gate.

- [ ] **Step 1: Write the failing identity test**

Create `scripts/__tests__/identity.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const readJson = (rel) => JSON.parse(readFileSync(path.join(ROOT, rel), 'utf8'));

test('root package is spargs', () => {
  assert.equal(readJson('package.json').name, 'spargs');
});

test('frontend package is spargs-frontend', () => {
  assert.equal(readJson('frontend/package.json').name, 'spargs-frontend');
});

test('mobile package is spargs-mobile', () => {
  assert.equal(readJson('mobile/package.json').name, 'spargs-mobile');
});

test('backend app name is Spargs', () => {
  const env = readFileSync(path.join(ROOT, 'backend/.env.example'), 'utf8');
  assert.match(env, /^APP_NAME=Spargs$/m);
});

test('mobile identity is Spargs, not Canna', () => {
  const app = readJson('mobile/app.json').expo;
  assert.equal(app.name, 'Spargs');
  assert.equal(app.slug, 'spargs-mobile');
  assert.equal(app.scheme, 'spargs');
  assert.equal(app.ios.bundleIdentifier, 'za.co.spargs.mobile');
  assert.equal(app.android.package, 'za.co.spargs.mobile');
  assert.doesNotMatch(JSON.stringify(app), /cannacollective|Canna Collective/i);
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node --test scripts/__tests__/identity.test.mjs`
Expected: FAIL on the package names and app identity.

- [ ] **Step 3: Apply the identity renames**

Modify `package.json`:
```json
{
  "name": "spargs",
  "description": "Spargs — multi-service retail platform: Laravel API, Next.js web, Expo mobile.",
  "engines": { "node": ">=20.19 <23" }
}
```

Modify `frontend/package.json`: `"name": "spargs-frontend"`.

Modify `mobile/package.json`: `"name": "spargs-mobile"`.

Modify `backend/.env.example`: `APP_NAME=Spargs`.

Modify `mobile/app.json` Expo keys (set only these fields; keep `description`, `version`, `sdkVersion`, `orientation`, `icon`, `userInterfaceStyle`, `android.androidStatusBar`, `android.adaptiveIcon`, `web`, and `plugins` untouched):
```json
"name": "Spargs",
"slug": "spargs-mobile",
"scheme": "spargs",
"ios": { "supportsTablet": true, "bundleIdentifier": "za.co.spargs.mobile" },
"android": { "package": "za.co.spargs.mobile" }
```
Keep the existing status-bar and adaptive-icon *values* for Task 6/10 (they are colour work, not identity work). Do not replace the whole `android` object: `androidStatusBar` and `adaptiveIcon` stay in place alongside the new `package`.

- [ ] **Step 4: Run the identity test to verify it passes**

Run: `node --test scripts/__tests__/identity.test.mjs`
Expected: PASS, 5 tests.

- [ ] **Step 5: Wire repo script tests into the root gate**

Modify `scripts/test-all.mjs` so the suites list starts with:
```js
results.push(run('repo scripts (node --test)', 'node', ['--test', 'scripts/__tests__'], '.'));
```
Place it before the backend suite.

- [ ] **Step 6: Commit**

```bash
git add package.json frontend/package.json mobile/package.json backend/.env.example mobile/app.json scripts/__tests__/identity.test.mjs scripts/test-all.mjs
git commit -m "chore: rename repository identity to Spargs"
```

---

### Task 3: Make first-run setup create shared map storage and curate the docs

**Files:**
- Create: `scripts/lib/junctions.mjs`
- Create: `scripts/__tests__/junctions.test.mjs`
- Create: `README.md`
- Create: `docs/README.md`
- Modify: `scripts/setup.mjs`
- Delete: `docs/superpowers/plans/2026-11-17-gpx-trail-export.md`
- Delete: `docs/superpowers/specs/2026-11-17-gpx-trail-export-design.md`

**Interfaces:**
- Consumes: `scripts/setup.mjs`, the copied docs tree.
- Produces: `planJunctions({ platform, repoRoot, sourceRoot, exists, sourceExists }) -> Array<{ name, link, target, action: 'exists'|'create'|'manual', command }>` and a setup script that applies it.

- [ ] **Step 1: Write the failing junction-plan test**

Create `scripts/__tests__/junctions.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { planJunctions } from '../lib/junctions.mjs';

const root = 'C:/spargs';
const source = 'C:/cannacollective';

test('plans both junctions with the exact Windows command', () => {
  const plan = planJunctions({
    platform: 'win32',
    repoRoot: root,
    sourceRoot: source,
    exists: () => false,
    sourceExists: () => true,
  });
  assert.deepEqual(plan.map((j) => j.name), ['assets/maps', 'valhalla-src']);
  assert.equal(plan[0].action, 'create');
  assert.match(plan[0].command, /mklink \/J/);
});

test('does not recreate an existing junction', () => {
  const plan = planJunctions({
    platform: 'win32',
    repoRoot: root,
    sourceRoot: source,
    exists: () => true,
    sourceExists: () => true,
  });
  assert.ok(plan.every((j) => j.action === 'exists'));
});

test('prints the exact command when the source is missing', () => {
  const plan = planJunctions({
    platform: 'win32',
    repoRoot: root,
    sourceRoot: source,
    exists: () => false,
    sourceExists: () => false,
  });
  assert.equal(plan[0].action, 'manual');
  assert.match(
    plan[0].command,
    /mklink \/J "C:\\spargs\\assets\\maps" "C:\\cannacollective\\assets\\maps"/
  );
});

test('uses a symlink on POSIX', () => {
  const plan = planJunctions({
    platform: 'linux',
    repoRoot: '/spargs',
    sourceRoot: '/cannacollective',
    exists: () => false,
    sourceExists: () => true,
  });
  assert.equal(plan[0].action, 'create');
  assert.match(plan[0].command, /^ln -s /);
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node --test scripts/__tests__/junctions.test.mjs`
Expected: FAIL with `Cannot find module '../lib/junctions.mjs'`.

- [ ] **Step 3: Implement the junction planner**

Create `scripts/lib/junctions.mjs`:
```js
import path from 'node:path';

export const JUNCTIONS = [
  { name: 'assets/maps', target: 'assets/maps' },
  { name: 'valhalla-src', target: 'valhalla-src' },
];

export function planJunctions({
  platform,
  repoRoot,
  sourceRoot,
  exists = () => false,
  sourceExists = () => true,
}) {
  const join = platform === 'win32' ? path.win32.join : path.posix.join;
  return JUNCTIONS.map(({ name, target }) => {
    const link = join(repoRoot, name);
    const realTarget = join(sourceRoot, target);
    const command =
      platform === 'win32'
        ? `cmd /c mklink /J "${link}" "${realTarget}"`
        : `ln -s "${realTarget}" "${link}"`;
    if (exists(link)) return { name, link, target: realTarget, action: 'exists', command };
    if (!sourceExists(realTarget)) return { name, link, target: realTarget, action: 'manual', command };
    return { name, link, target: realTarget, action: 'create', command };
  });
}
```

- [ ] **Step 4: Run the junction test to verify it passes**

Run: `node --test scripts/__tests__/junctions.test.mjs`
Expected: PASS, 4 tests.

- [ ] **Step 5: Apply the junctions from setup**

Modify `scripts/setup.mjs`:
- Change the `node:fs` import to `import { copyFileSync, existsSync, mkdirSync } from 'node:fs';` (`spawnSync` is already imported) and add `import { planJunctions } from './lib/junctions.mjs';`.
- Resolve `const SOURCE_ROOT = process.env.SPARGS_MAP_SOURCE ?? path.resolve(ROOT, '..', 'cannacollective');`
- Add `applyJunctions()` before the Node installs:
```js
function applyJunctions() {
  const plan = planJunctions({
    platform: process.platform,
    repoRoot: ROOT,
    sourceRoot: SOURCE_ROOT,
    exists: (p) => existsSync(p),
    sourceExists: (p) => existsSync(p),
  });
  for (const j of plan) {
    if (j.action === 'exists') {
      console.log(green(`• ${j.name}: shared link already present`));
    } else if (j.action === 'manual') {
      console.log(yellow(`• ${j.name}: source missing. Run:`));
      console.log(yellow(`  ${j.command}`));
    } else {
      if (process.platform !== 'win32') mkdirSync(path.dirname(j.link), { recursive: true });
      const res = spawnSync(j.command, { shell: true, stdio: 'inherit' });
      if (res.status === 0) console.log(green(`• ${j.name}: shared link created`));
      else { console.log(yellow(`• ${j.name}: could not create link. Run:`)); console.log(yellow(`  ${j.command}`)); }
    }
  }
}
```
- Change the banner from `Canna Collective setup` to `Spargs setup`.

- [ ] **Step 6: Curate the docs and write the root README**

Delete the two GPX trail-export docs. Keep `ferrostar-setup.md`, `routing-valhalla.md`, the rustgis plan/spec/report, and the Ferrostar plan/spec/report.

Create `docs/README.md` listing the kept engineering docs and stating that Canna brand/design/trail-export docs are intentionally absent.

Create `README.md` with:
- what Spargs is (phase-0 scaffold),
- prerequisite versions (Node 20.19+, PHP 8.2+, Composer),
- `npm run setup`,
- the junction rule and `SPARGS_MAP_SOURCE` override,
- `npm test`, `npm run typecheck`, `npm run build`, `npm run brand:check`,
- a note that `assets/maps` and `valhalla-src` are shared and gitignored.

- [ ] **Step 7: Verify setup is idempotent**

Run: `npm run setup`
Expected: exits 0; the two shared links report `already present` (or are created if missing); Node installs run only when `node_modules` is absent.

- [ ] **Step 8: Commit**

```bash
git add scripts/lib/junctions.mjs scripts/__tests__/junctions.test.mjs scripts/setup.mjs README.md docs/README.md
git add -u docs/superpowers/plans/2026-11-17-gpx-trail-export.md docs/superpowers/specs/2026-11-17-gpx-trail-export-design.md
git commit -m "chore: share map storage on setup and curate docs"
```

---

### Task 4: Prove the scaffold baseline is green

**Files:**
- Modify: only files needed to fix scaffold regressions.

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: a verified baseline where the existing suites and build pass before brand work starts.

- [ ] **Step 1: Run the full test gate**

Run: `npm test`
Expected: `repo scripts` PASS; backend PASS or SKIP (PHP unavailable); frontend PASS; mobile PASS. No FAIL.

- [ ] **Step 2: Run typecheck**

Run: `npm run typecheck`
Expected: frontend and mobile `tsc --noEmit` both pass.

- [ ] **Step 3: Run the production build**

Run: `npm run build`
Expected: Next.js build completes with no type or lint errors.

- [ ] **Step 4: Fix only scaffold regressions**

If a suite fails because of the copy/rename, fix the fixture or import. The source tree already has one known red test: `frontend/src/lib/__tests__/design-guard.test.ts` asserts single-quoted radii (`button: '12px'`) while `tailwind.config.ts` uses double quotes. Update those assertions to double quotes; Task 6 keeps the same radius values when it rewrites the colour assertions. Do not start brand changes here. Re-run Steps 1–3 until green.

- [ ] **Step 5: Confirm a clean tree and commit any fixes**

Run: `git status --short`
Expected: only intentional fixes (if any). Commit:
```bash
git add -A
git commit -m "chore: verify spargs scaffold baseline"
```
If there were no fixes, run `git status --short` and leave the tree clean; no empty commit.

---

## Phase 1 — Brand Foundation

### Task 5: Create the canonical brand module and the drift gate

**Files:**
- Create: `brand/tokens.ts`
- Create: `brand/geometry.ts`
- Create: `brand/morphs.ts`
- Create: `brand/index.ts`
- Create: `scripts/sync-brand.mjs`
- Create: `scripts/__tests__/brand-sync.test.mjs`
- Create: `docs/brand.md`
- Modify: `package.json` scripts
- Generated: `frontend/src/brand/{tokens,geometry,morphs,index}.ts`
- Generated: `mobile/src/brand/{tokens,geometry,morphs,index}.ts`
- Generated: `frontend/src/app/brand.css`
- Modify: `frontend/package.json`, `mobile/package.json` dependencies

**Interfaces:**
- Consumes: `d3-interpolate-path@^2.3.0`; the Spargs brand libraries at `C:\Users\Acer\Documents\Software\Just\spargs-logo-library` and `...-two`.
- Produces: `brandTokens`, `themeColors`, `variantLabels`, `toneMap`, `SpargsTheme`, `SpargsVariant`, `RetailContextKey`, `BrandState`, `MORPH_TARGETS`, `getMorphInterpolator(from, to)`, `resolveEase(ease)`, `MARK_WIDTH`, `MARK_HEIGHT`, `S_PATH`, `BAR_PATHS`, `S_SHAPE`, `HORIZON_BARS`.

- [ ] **Step 1: Install the path interpolator**

Run:
```bash
cd frontend && npm install d3-interpolate-path@^2.3.0 && npm install -D @types/d3-interpolate-path@^2.0.3
cd ../mobile && npm install d3-interpolate-path@^2.3.0 && npm install -D @types/d3-interpolate-path@^2.0.3
```

- [ ] **Step 2: Write the failing brand-sync test**

Create `scripts/__tests__/brand-sync.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBrandDrift, computeBrandOutputs, formatBrandDrift } from '../sync-brand.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

test('tokens carry the exact Spargs palette', () => {
  const tokens = source('brand/tokens.ts');
  for (const hex of ['#00468B', '#002B5C', '#F37021', '#FF8538', '#F8FAFC', '#EDF4FB', '#DDEAF6', '#A8C5DF', '#0A1628']) {
    assert.ok(tokens.includes(hex), `missing ${hex}`);
  }
});

test('tone map has no fuel prepayment language', () => {
  const tokens = source('brand/tokens.ts');
  assert.doesNotMatch(tokens, /prepay|pre-pay|authorised/i);
});

test('all seven brand states have morph targets', () => {
  const morphs = source('brand/morphs.ts');
  for (const state of ['idle', 'nxiba', 'fuel', 'loading', 'success', 'error']) {
    assert.match(morphs, new RegExp(`\\b${state}\\s*:`), `missing ${state}`);
  }
});

test('brand:check passes when generated files match the source', () => {
  assert.deepEqual(checkBrandDrift(), []);
});

test('brand:check names every stale generated file', () => {
  const outputs = computeBrandOutputs();
  const drift = checkBrandDrift(outputs, () => 'stale contents');
  assert.equal(drift.length, outputs.length);
  const report = formatBrandDrift(drift);
  for (const { to } of outputs) assert.ok(report.includes(to), `report missing ${to}`);
});
```

- [ ] **Step 3: Run it to verify it fails**

Run: `node --test scripts/__tests__/brand-sync.test.mjs`
Expected: FAIL with `Cannot find module '../sync-brand.mjs'`.

- [ ] **Step 4: Create the canonical geometry**

Create `brand/geometry.ts` by porting `src/brand/geometry.ts` from `spargs-logo-library` verbatim: `PathCommand`, `MARK_WIDTH`, `MARK_HEIGHT`, `S_SHAPE`, `HORIZON_BARS`, `commandsToSvgPath`, `roundedBarCommands`, `S_PATH`, `BAR_PATHS`.

- [ ] **Step 5: Create the canonical tokens**

Create `brand/tokens.ts` from `spargs-logo-library-two/src/brand/tokens.ts` with these changes:
- Keep `brandTokens.colors` with these exact keys and double-quoted hex values (the CSS generator regex depends on them): `primary`, `midnight`, `orange`, `orangeHighlight`, `paper`, `powder`, `paleBlue`, `mist`, `darkSurface`, `success`, `warning` (new, `"#B45309"`), and `error`, plus the library's `white`, `ink`, `disabled`, and `successBright`.
- Keep `SpargsTheme`, `SpargsVariant`, `themeColors`, `variantLabels`.
- Remove `brandTokens.glass`, `brandTokens.pbr`, `brandTokens.safeZones`, `GLASS_MATERIAL_PRESETS`, `GlassMaterialPreset`, and `GlassPresetConfig` (3D/glass studio is out of scope).
- Keep `RetailContextKey` and `toneMap`, but rewrite the `fuel` entries so fuel provides information only, never prepayment. For example:
```ts
fuel: {
  title: "Connecting to Spargs Fuel…",
  subtitle: "Fetching today's forecourt prices and station details.",
},
```
and for `empty`:
```ts
fuel: {
  title: "No fuel prices published yet.",
  subtitle: "Check the forecourt board for current prices.",
  cta: "View Fuel",
},
```
- Success fuel copy must not claim a pump was authorised; use "Fuel prices are available."

- [ ] **Step 6: Create the canonical morph map**

Create `brand/morphs.ts` by porting `spargs-logo-library-two/src/brand/morphTargets.ts`:
- Export `BrandState` with exactly `idle | nxiba | sella | fuel | loading | success | error`.
- Export `MorphConfig` with `id`, `label`, `department`, `description`, `commands`, `path`, `barsBehavior`, `barsTargetOpacity`, `duration`, `ease`.
- Export `MORPH_TARGETS: Record<BrandState, MorphConfig>` using the library's `NXIBA_COMMANDS`, `FUEL_COMMANDS`, `SUCCESS_COMMANDS` and the master `S_SHAPE`.
- Drop the `GlassMaterialPreset` import from the source file.
- Drop `geometry3DKey`, `glassPreset`, `supports3D`, `anchorCount`, `shapeIndex`, `map`, `type`, `timelineLabel`.
- Add:
```ts
import { interpolatePath } from 'd3-interpolate-path';

const cache = new Map<string, (t: number) => string>();

export function getMorphInterpolator(from: BrandState, to: BrandState): (t: number) => string {
  const key = `${from}->${to}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const fn =
    from === to
      ? () => MORPH_TARGETS[from].path
      : (interpolatePath(MORPH_TARGETS[from].path, MORPH_TARGETS[to].path) as (t: number) => string);
  cache.set(key, fn);
  return fn;
}

const EASE_CURVES: Record<string, [number, number, number, number]> = {
  'power2.inOut': [0.4, 0, 0.2, 1],
  'power2.out': [0, 0, 0.2, 1],
  'power2.in': [0.4, 0, 1, 1],
  'sine.inOut': [0.37, 0, 0.63, 1],
  'elastic.out(1, 0.55)': [0.16, 1, 0.3, 1],
};

export function resolveEase(ease: string): [number, number, number, number] {
  return EASE_CURVES[ease] ?? [0.16, 1, 0.3, 1];
}
```

- [ ] **Step 7: Add the barrel and the sync script**

Create `brand/index.ts` exporting `./tokens`, `./geometry`, `./morphs`.

Create `scripts/sync-brand.mjs`:
```js
#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HEADER = '// GENERATED from brand/. Do not edit. Run `npm run brand:sync`.\n';
const COPIES = ['tokens.ts', 'geometry.ts', 'morphs.ts', 'index.ts'];

function brandCss(tokensSource) {
  const pick = (name) => {
    const m = tokensSource.match(new RegExp(`${name}:\\s*"(#[0-9A-Fa-f]{6})"`));
    if (!m) throw new Error(`token ${name} not found`);
    return m[1];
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
  read = (abs) => (existsSync(abs) ? readFileSync(abs, 'utf8') : null)
) {
  return outputs.filter(({ to, content }) => read(path.join(ROOT, to)) !== content);
}

export function formatBrandDrift(drift) {
  return ['Brand drift detected. Run `npm run brand:sync`:', ...drift.map((d) => `  ${d.to}`)].join('\n');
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
    const abs = path.join(ROOT, to);
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  console.log(`brand:sync wrote ${outputs.length} files`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
```

Add to root `package.json` scripts:
```json
"brand:sync": "node scripts/sync-brand.mjs",
"brand:check": "node scripts/sync-brand.mjs --check"
```

- [ ] **Step 8: Generate and verify**

Run:
```bash
npm run brand:sync
npm run brand:check
node --test scripts/__tests__/brand-sync.test.mjs
```
Expected: sync writes 9 files, check prints `brand:check ok (9 files)`, tests pass.

- [ ] **Step 9: Document the brand module**

Create `docs/brand.md` covering: canonical sources, generated files, the sync/check commands, the 8 themes, 9 variants, 7 states, the loader set, the motion gate fields, and the rule "never edit generated files".

- [ ] **Step 10: Commit**

```bash
git add brand scripts/sync-brand.mjs scripts/__tests__/brand-sync.test.mjs docs/brand.md package.json frontend/package.json mobile/package.json frontend/package-lock.json mobile/package-lock.json frontend/src/brand mobile/src/brand frontend/src/app/brand.css
git commit -m "feat: add canonical Spargs brand module and drift gate"
```

---

### Task 6: Remap the web theme, metadata and brand constants

**Files:**
- Create: `frontend/src/lib/__tests__/brand-tokens.test.ts`
- Modify: `frontend/tailwind.config.ts`
- Modify: `frontend/src/app/globals.css`
- Modify: `frontend/src/app/layout.tsx`
- Modify: `frontend/src/lib/brand.ts`
- Modify: `frontend/src/app/not-found.tsx`
- Modify: `frontend/src/lib/__tests__/design-guard.test.ts`
- Delete: `frontend/src/app/fonts/handlee/`
- Delete: `frontend/src/app/fonts/fraunces/`

**Interfaces:**
- Consumes: `frontend/src/app/brand.css` and the palette from Task 5.
- Produces: a Tailwind theme keyed `primary` (navy), `midnight`, `accent`/`orange`, `highlight`, `surface`/`canvas`, `powder`, `paleBlue`, `mist`, `foreground`/`ink`, `border`, `success`, `warning`, `error`; Inter-only font families; Spargs metadata.

- [ ] **Step 1: Write the failing brand-token test**

Create `frontend/src/lib/__tests__/brand-tokens.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

describe('Spargs web theme', () => {
  it('uses the exact Spargs palette', () => {
    const cfg = read('tailwind.config.ts');
    for (const hex of ['#00468B', '#002B5C', '#F37021', '#FF8538', '#F8FAFC', '#EDF4FB', '#DDEAF6', '#A8C5DF', '#0A1628']) {
      expect(cfg).toContain(hex);
    }
  });

  it('has no Canna brand colours or fonts in the theme surfaces', () => {
    for (const rel of ['tailwind.config.ts', 'src/app/globals.css', 'src/lib/brand.ts']) {
      const text = read(rel);
      for (const stale of ['#254B3B', '#1B3A2D', '#EFE51D', '#8A5B22', '#161614', '#F6F2E9', '#17211D', '#E5EAE1', 'handlee', 'fraunces']) {
        expect(text.toLowerCase()).not.toContain(stale.toLowerCase());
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
          const text = readFileSync(full, 'utf8');
          for (const hex of stale) {
            if (text.toLowerCase().includes(hex.toLowerCase())) hits.push(`${full.slice(ROOT.length + 1)}: ${hex}`);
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
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd frontend && npx vitest run src/lib/__tests__/brand-tokens.test.ts`
Expected: FAIL on the palette and stale Canna values.

- [ ] **Step 3: Replace the Tailwind theme**

Set `frontend/tailwind.config.ts` `colors` to:
```ts
colors: {
  primary: { DEFAULT: '#00468B', dark: '#002B5C', light: '#DDEAF6' },
  accent: { DEFAULT: '#F37021', dark: '#C4510F', light: '#FFE3D2' },
  midnight: '#002B5C',
  orange: '#F37021',
  highlight: '#FF8538',
  success: '#0D9488',
  warning: '#B45309',
  error: '#DC2626',
  surface: '#F8FAFC',
  powder: '#EDF4FB',
  paleBlue: '#DDEAF6',
  mist: '#A8C5DF',
  foreground: '#0A1628',
  border: '#DDEAF6',
  ink: '#0A1628',
  canvas: '#F8FAFC',
  // Transitional aliases: existing components still use the Canna class names.
  // Point them at Spargs colours now so nothing renders unstyled; rename the
  // call sites to the semantic keys in Phase 2 and delete these then.
  botanical: '#DDEAF6',
  moss: '#A8C5DF',
  forest: { DEFAULT: '#00468B', strong: '#002B5C', bright: '#1E5FA8', deep: '#002B5C', soft: '#DDEAF6' },
  bronze: { DEFAULT: '#F37021', dark: '#C4510F', soft: '#FFE3D2' },
  myyellow: '#FF8538',
}
```
Set every `fontFamily` entry (`sans`, `display`, `accent`, `serif`) to `["var(--font-inter)", "system-ui", "sans-serif"]`. Keep the radius scale unchanged.

- [ ] **Step 4: Remap the global CSS and replace stale hexes in source**

In `frontend/src/app/globals.css`:
- Add `@import "./brand.css";` after the Tailwind import.
- Replace the `:root` colour declarations with a comment that brand colours come from `brand.css`; keep the motion tokens.
- Replace every remaining Canna hex in the file (including gradients, shadows and focus rings) with a Spargs token or `var(--color-*)` reference.
- Change the Canna-specific password comment to "Spargs fields".
- Keep the existing base/utilities rules.

Then replace stale Canna hexes across all `frontend/src/**/*.{ts,tsx}` files (the `brand-tokens.test.ts` source-scan gate is the check). Use this mapping:
- `#254B3B` (forest) → `#00468B` (primary navy) or `var(--color-primary)` in CSS
- `#1B3A2D` (forest-strong) → `#002B5C` (midnight) or `var(--color-primary-dark)`
- `#EFE51D` (yellow) → `#F37021` (orange) or `var(--color-accent)`
- `#8A5B22` (bronze) → `#C4510F` (accent-dark)
- `#161614` (charcoal) → `#0A1628` (dark surface / ink)
- `#F6F2E9` (warm canvas) → `#F8FAFC` (paper / surface)
- `#17211D` (warm ink) → `#0A1628` (ink)
- `#E5EAE1` (warm divider) → `#DDEAF6` (pale blue / border)

Do not touch `#DC2626` (error red) — it is the Spargs error token. Do not touch hexes inside `__tests__` or test fixtures.

- [ ] **Step 5: Set Spargs metadata and remove unused fonts**

In `frontend/src/app/layout.tsx`:
```ts
import type { Metadata } from 'next'
import './globals.css'
import { inter } from './fonts/inter/inter'
import { Providers } from '@/lib/providers'
import { NavigationProgress } from '@/components/NavigationProgress'
import Header from '@/components/Header'

export const metadata: Metadata = {
  title: { default: 'Spargs', template: '%s · Spargs' },
  description: 'Groceries, Nxiba clothing and Spargs Fuel from your local Eastern Cape and KZN stores.',
}
```
Remove the Handlee/Fraunces imports and their `className` variables. Body stays `font-sans ${inter.variable} bg-surface text-foreground`.

Delete the `handlee` and `fraunces` directories. In `not-found.tsx`, remove the `fontFamily: 'var(--font-handlee)'` style; use `font-display` (which now resolves to Inter).

- [ ] **Step 6: Update the brand constants**

In `frontend/src/lib/brand.ts` set:
```ts
export const BRAND = {
  name: 'Spargs',
  shortName: 'Spargs',
  tagline: 'your local store',
  legalName: 'Spargs',
  domain: 'spargs.co.za',
  supportEmail: 'hello@spargs.co.za',
  minimumAge: 18,
  ageStorageKey: 'spargs_age_verified',
} as const
```
`minimumAge`/`ageStorageKey` are removed with the age gate in Task 12; keeping them until then avoids breaking the current gate.

- [ ] **Step 7: Update the design guard**

Rewrite the first `describe` in `frontend/src/lib/__tests__/design-guard.test.ts` to assert the new palette (`#00468B`, `#002B5C`, `#F37021`, `#FF8538`) and keep the radius and dead-dependency guards unchanged.

- [ ] **Step 8: Run the web token and guard tests**

Run:
```bash
cd frontend
npx vitest run src/lib/__tests__/brand-tokens.test.ts src/lib/__tests__/design-guard.test.ts
```
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add frontend/tailwind.config.ts frontend/src/app/globals.css frontend/src/app/layout.tsx frontend/src/lib/brand.ts frontend/src/app/not-found.tsx frontend/src/lib/__tests__/brand-tokens.test.ts frontend/src/lib/__tests__/design-guard.test.ts
git add -u frontend/src/app/fonts/handlee frontend/src/app/fonts/fraunces
git commit -m "feat: remap web theme and metadata to Spargs"
```

---

### Task 7: Add the web animation gate, brand provider and transition primitives

**Files:**
- Create: `frontend/src/components/brand/useAnimationGate.ts`
- Create: `frontend/src/components/brand/SpargsBrandProvider.tsx`
- Create: `frontend/src/components/brand/useSpargsViewTransition.ts`
- Create: `frontend/src/components/brand/FlyToCart.tsx`
- Create: `frontend/src/components/brand/__tests__/useAnimationGate.test.tsx`
- Create: `frontend/src/components/brand/__tests__/SpargsBrandProvider.test.tsx`
- Create: `frontend/src/components/brand/__tests__/useSpargsViewTransition.test.tsx`
- Create: `frontend/src/components/brand/__tests__/FlyToCart.test.tsx`
- Modify: `frontend/src/lib/providers.tsx`

**Interfaces:**
- Consumes: `BrandState` from `@/brand/morphs`.
- Produces:
  - `AnimationGateState` with `prefersReducedMotion`, `isLowEndDevice`, `hardwareConcurrency`, `deviceMemory`, `allowLogoMotion`, `allowShimmer`, `allowFlyToCart`, `pixelRatioCap`.
  - `SpargsBrandProvider({ children, initialState? })`, `useSpargsBrand()` returning `{ state, previousState, setState, gate, announce, lastAnnouncement }`.
  - `useSpargsViewTransition(): (update: () => void) => void`.
  - `FlyToCartProvider`, `useFlyToCart(): { flyToCart(source: DOMRect, label?: string): void }`.

- [ ] **Step 1: Write the failing gate test**

Create `frontend/src/components/brand/__tests__/useAnimationGate.test.tsx`:
```tsx
import { renderHook } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useAnimationGate } from '../useAnimationGate'

function setEnv({ reduce = false, cores = 8, memory = 8 } = {}) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion') ? reduce : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
  Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, value: cores })
  Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: memory })
}

describe('useAnimationGate', () => {
  beforeEach(() => vi.unstubAllGlobals())

  it('allows motion on a capable device', () => {
    setEnv()
    const { result } = renderHook(() => useAnimationGate())
    expect(result.current.prefersReducedMotion).toBe(false)
    expect(result.current.allowLogoMotion).toBe(true)
    expect(result.current.allowShimmer).toBe(true)
    expect(result.current.allowFlyToCart).toBe(true)
  })

  it('disables motion when the user prefers reduced motion', () => {
    setEnv({ reduce: true })
    const { result } = renderHook(() => useAnimationGate())
    expect(result.current.allowLogoMotion).toBe(false)
    expect(result.current.allowShimmer).toBe(false)
    expect(result.current.allowFlyToCart).toBe(false)
  })

  it('disables motion on a low-end device and caps pixel ratio', () => {
    setEnv({ cores: 2, memory: 2 })
    const { result } = renderHook(() => useAnimationGate())
    expect(result.current.isLowEndDevice).toBe(true)
    expect(result.current.allowLogoMotion).toBe(false)
    expect(result.current.pixelRatioCap).toBe(1.5)
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd frontend && npx vitest run src/components/brand/__tests__/useAnimationGate.test.tsx`
Expected: FAIL with `Cannot find module '../useAnimationGate'`.

- [ ] **Step 3: Implement the gate**

Create `useAnimationGate.ts`:
```ts
import { useEffect, useState } from 'react'

export interface AnimationGateState {
  prefersReducedMotion: boolean
  isLowEndDevice: boolean
  hardwareConcurrency: number
  deviceMemory: number | null
  allowLogoMotion: boolean
  allowShimmer: boolean
  allowFlyToCart: boolean
  pixelRatioCap: number
}

function readReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export function useAnimationGate(): AnimationGateState {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(readReducedMotion)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setPrefersReducedMotion(media.matches)
    media.addEventListener?.('change', onChange)
    return () => media.removeEventListener?.('change', onChange)
  }, [])

  const hardwareConcurrency =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 8
  const deviceMemory =
    typeof navigator !== 'undefined' && typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory === 'number'
      ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory!
      : null
  const isLowEndDevice = hardwareConcurrency <= 4 || (deviceMemory !== null && deviceMemory <= 4)
  const allow = !prefersReducedMotion && !isLowEndDevice

  return {
    prefersReducedMotion,
    isLowEndDevice,
    hardwareConcurrency,
    deviceMemory,
    allowLogoMotion: allow,
    allowShimmer: allow,
    allowFlyToCart: allow,
    pixelRatioCap: isLowEndDevice ? 1.5 : 2,
  }
}
```

- [ ] **Step 4: Run the gate test to verify it passes**

Run: `cd frontend && npx vitest run src/components/brand/__tests__/useAnimationGate.test.tsx`
Expected: PASS, 3 tests.

- [ ] **Step 5: Write the failing provider test**

Create `SpargsBrandProvider.test.tsx`:
```tsx
import { render, screen, act } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { SpargsBrandProvider, useSpargsBrand } from '../SpargsBrandProvider'

function Probe() {
  const { state, previousState, setState } = useSpargsBrand()
  return (
    <button onClick={() => setState('nxiba')}>
      {state}:{previousState}
    </button>
  )
}

describe('SpargsBrandProvider', () => {
  it('starts idle and records the previous state', () => {
    render(<SpargsBrandProvider><Probe /></SpargsBrandProvider>)
    expect(screen.getByRole('button').textContent).toBe('idle:idle')
    act(() => screen.getByRole('button').click())
    expect(screen.getByRole('button').textContent).toBe('nxiba:idle')
  })

  it('writes the brand state onto the document element', () => {
    render(<SpargsBrandProvider initialState="fuel"><Probe /></SpargsBrandProvider>)
    expect(document.documentElement.dataset.brandState).toBe('fuel')
  })
})
```

- [ ] **Step 6: Implement the provider**

Create `SpargsBrandProvider.tsx`:
```tsx
'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { BrandState } from '@/brand/morphs';
import { useAnimationGate, type AnimationGateState } from './useAnimationGate';

interface BrandStatePair { state: BrandState; previousState: BrandState }

export interface SpargsBrandContextValue {
  state: BrandState;
  previousState: BrandState;
  setState: (next: BrandState) => void;
  gate: AnimationGateState;
  announce: (message: string, priority?: 'polite' | 'assertive') => void;
  lastAnnouncement: string;
}

const Ctx = createContext<SpargsBrandContextValue | null>(null);

export function SpargsBrandProvider({ children, initialState = 'idle' }: { children: React.ReactNode; initialState?: BrandState }) {
  const gate = useAnimationGate();
  const [pair, dispatchState] = useReducer(
    (current: BrandStatePair, next: BrandState): BrandStatePair =>
      current.state === next ? current : { state: next, previousState: current.state },
    { state: initialState, previousState: initialState }
  );
  const { state, previousState } = pair;
  const [lastAnnouncement, setLastAnnouncement] = useState('');
  const liveRef = useRef<HTMLParagraphElement | null>(null);

  const setState = useCallback((next: BrandState) => dispatchState(next), []);

  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    setLastAnnouncement(message);
    if (liveRef.current) liveRef.current.setAttribute('aria-live', priority);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.brandState = state;
    document.documentElement.dataset.reducedMotion = String(gate.prefersReducedMotion);
    document.documentElement.dataset.lowEnd = String(gate.isLowEndDevice);
  }, [state, gate.prefersReducedMotion, gate.isLowEndDevice]);

  const value = useMemo(
    () => ({ state, previousState, setState, gate, announce, lastAnnouncement }),
    [state, previousState, setState, gate, announce, lastAnnouncement]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <p ref={liveRef} className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {lastAnnouncement}
      </p>
    </Ctx.Provider>
  );
}

export function useSpargsBrand(): SpargsBrandContextValue {
  const value = useContext(Ctx);
  if (!value) throw new Error('useSpargsBrand must be used inside SpargsBrandProvider');
  return value;
}
```

- [ ] **Step 7: Run the provider test to verify it passes**

Run: `cd frontend && npx vitest run src/components/brand/__tests__/SpargsBrandProvider.test.tsx`
Expected: PASS, 2 tests.

- [ ] **Step 8: Write and implement the view-transition helper**

Test (`useSpargsViewTransition.test.tsx`):
```tsx
import { renderHook } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { SpargsBrandProvider } from '../SpargsBrandProvider'
import { useSpargsViewTransition } from '../useSpargsViewTransition'

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <SpargsBrandProvider>{children}</SpargsBrandProvider>
)

describe('useSpargsViewTransition', () => {
  it('calls the update directly when the API is missing', () => {
    const { result } = renderHook(() => useSpargsViewTransition(), { wrapper })
    const update = vi.fn()
    result.current(update)
    expect(update).toHaveBeenCalledOnce()
  })

  it('uses document.startViewTransition when available', () => {
    const start = vi.fn((cb: () => void) => cb())
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: start })
    const { result } = renderHook(() => useSpargsViewTransition(), { wrapper })
    const update = vi.fn()
    result.current(update)
    expect(start).toHaveBeenCalledOnce()
    expect(update).toHaveBeenCalledOnce()
  })
})
```
Implementation:
```ts
import { useCallback } from 'react'
import { useSpargsBrand } from './SpargsBrandProvider'

type DocWithViewTransition = Document & { startViewTransition?: (cb: () => void) => void }

export function useSpargsViewTransition() {
  const { gate } = useSpargsBrand()
  return useCallback((update: () => void) => {
    const doc = document as DocWithViewTransition
    if (!gate.allowLogoMotion || typeof doc.startViewTransition !== 'function') {
      update()
      return
    }
    doc.startViewTransition(update)
  }, [gate.allowLogoMotion])
}
```
The hook must be used inside the provider; the test wraps with `SpargsBrandProvider`.

- [ ] **Step 9: Write and implement the fly-to-cart primitive**

Test (`FlyToCart.test.tsx`):
```tsx
import { render, screen, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { SpargsBrandProvider } from '../SpargsBrandProvider'
import { FlyToCartProvider, useFlyToCart } from '../FlyToCart'

function setReduce(reduce: boolean) {
  vi.stubGlobal('matchMedia', () => ({
    matches: reduce, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn(),
  }))
}

function Trigger() {
  const { flyToCart } = useFlyToCart()
  return <button onClick={() => flyToCart(new DOMRect(0, 0, 40, 40), 'Milk')}>fly</button>
}

function renderFly() {
  return render(
    <SpargsBrandProvider><FlyToCartProvider><Trigger /></FlyToCartProvider></SpargsBrandProvider>
  )
}

describe('FlyToCart', () => {
  beforeEach(() => vi.useFakeTimers())

  it('renders a fly node when motion is allowed', () => {
    setReduce(false)
    renderFly()
    act(() => screen.getByRole('button').click())
    expect(document.querySelector('[data-fly-to-cart]')).toBeTruthy()
  })

  it('does not render a fly node under reduced motion', () => {
    setReduce(true)
    renderFly()
    act(() => screen.getByRole('button').click())
    expect(document.querySelector('[data-fly-to-cart]')).toBeNull()
  })
})
```

Implementation:
```tsx
'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { useSpargsBrand } from './SpargsBrandProvider'

interface Fly { id: number; x: number; y: number; label?: string }
const Ctx = createContext<{ flyToCart: (source: DOMRect, label?: string) => void } | null>(null)

export function FlyToCartProvider({ children }: { children: React.ReactNode }) {
  const { gate } = useSpargsBrand()
  const [flies, setFlies] = useState<Fly[]>([])
  const nextId = useRef(0)

  const flyToCart = useCallback((source: DOMRect, label?: string) => {
    if (!gate.allowFlyToCart) return
    const id = nextId.current++
    setFlies((current) => [...current, { id, x: source.left, y: source.top, label }])
    window.setTimeout(() => setFlies((current) => current.filter((f) => f.id !== id)), 650)
  }, [gate.allowFlyToCart])

  return (
    <Ctx.Provider value={{ flyToCart }}>
      {children}
      {flies.map((fly) => (
        <motion.span
          key={fly.id}
          data-fly-to-cart
          aria-hidden="true"
          initial={{ x: fly.x, y: fly.y, scale: 1, opacity: 1 }}
          animate={{ x: window.innerWidth - 48, y: 24, scale: 0.25, opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none fixed left-0 top-0 z-50 h-10 w-10 rounded-full bg-orange"
        />
      ))}
    </Ctx.Provider>
  )
}

export function useFlyToCart() {
  const value = useContext(Ctx)
  if (!value) throw new Error('useFlyToCart must be used inside FlyToCartProvider')
  return value
}
```

- [ ] **Step 10: Wrap the app providers**

In `frontend/src/lib/providers.tsx`, nest:
```tsx
<SpargsBrandProvider>
  <FlyToCartProvider>
    {/* existing providers and children */}
  </FlyToCartProvider>
</SpargsBrandProvider>
```

- [ ] **Step 11: Run the brand motion tests**

Run:
```bash
cd frontend
npx vitest run src/components/brand/__tests__/useAnimationGate.test.tsx src/components/brand/__tests__/SpargsBrandProvider.test.tsx src/components/brand/__tests__/useSpargsViewTransition.test.tsx src/components/brand/__tests__/FlyToCart.test.tsx
```
Expected: PASS.

- [ ] **Step 12: Commit**

```bash
git add frontend/src/components/brand frontend/src/lib/providers.tsx
git commit -m "feat: add Spargs animation gate, brand provider and transition primitives"
```

---

### Task 8: Add the web Spargs logo and replace the Canna logo

**Files:**
- Create: `frontend/src/styles/spargs-brand.css`
- Create: `frontend/src/components/brand/SpargsLogo.tsx`
- Create: `frontend/src/components/brand/__tests__/SpargsLogo.test.tsx`
- Modify: `frontend/src/app/globals.css` (import the stylesheet)
- Modify: `frontend/src/components/Header.tsx`
- Modify: `frontend/src/components/Footer.tsx`
- Modify: `frontend/src/app/(auth)/auth/login/LoginClient.tsx`
- Modify: `frontend/src/app/not-found.tsx`
- Modify: `frontend/src/app/(auth)/auth/login/__tests__/LoginClient.test.tsx`
- Delete: `frontend/src/components/Logo.tsx`
- Delete: `frontend/src/components/__tests__/Logo.test.tsx`
- Delete: `frontend/src/components/animated-logo/`

**Interfaces:**
- Consumes: `@/brand/{geometry,tokens,morphs}`, `useSpargsBrand`.
- Produces: `SpargsLogo({ variant?, theme?, state?, size?, subBrand?, className?, title?, decorative? })`.

- [ ] **Step 1: Write the failing logo test**

Create `frontend/src/components/brand/__tests__/SpargsLogo.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { SpargsBrandProvider } from '../SpargsBrandProvider'
import { SpargsLogo } from '../SpargsLogo'

vi.stubGlobal('matchMedia', () => ({
  matches: false, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn(),
}))

describe('SpargsLogo', () => {
  it('exposes an accessible brand image', () => {
    render(<SpargsBrandProvider><SpargsLogo variant="horizontal-lockup" /></SpargsBrandProvider>)
    expect(screen.getByRole('img', { name: /Spargs/i })).toBeTruthy()
  })

  it('is hidden from assistive tech when decorative', () => {
    const { container } = render(<SpargsBrandProvider><SpargsLogo decorative /></SpargsBrandProvider>)
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('reflects the active brand state', () => {
    const { container } = render(<SpargsBrandProvider><SpargsLogo state="nxiba" /></SpargsBrandProvider>)
    expect(container.querySelector('svg')?.getAttribute('data-brand-state')).toBe('nxiba')
  })

  it('renders a static target path under reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn(),
    }))
    const { container } = render(<SpargsBrandProvider><SpargsLogo state="nxiba" /></SpargsBrandProvider>)
    expect(container.querySelector('svg')?.getAttribute('data-animated')).toBe('false')
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd frontend && npx vitest run src/components/brand/__tests__/SpargsLogo.test.tsx`
Expected: FAIL with `Cannot find module '../SpargsLogo'`.

- [ ] **Step 3: Port the logo artwork**

Create `SpargsLogo.tsx` by adapting `spargs-logo-library/src/brand/SpargsLogo.tsx`:
- Replace relative imports with `@/brand/geometry` and `@/brand/tokens`.
- Add the `decorative?: boolean` prop.
- Resolve `const { state: liveState, gate } = useSpargsBrand(); const activeState = state ?? liveState;`.
- Render the target path from `MORPH_TARGETS[activeState].path` for the initial SSR-safe mark.
- When `gate.allowLogoMotion` is true and the state changes, animate between paths:
```tsx
const from = useRef(MORPH_TARGETS[activeState].path)
const [path, setPath] = useState(MORPH_TARGETS[activeState].path)
useEffect(() => {
  if (!gate.allowLogoMotion) {
    setPath(MORPH_TARGETS[activeState].path)
    from.current = MORPH_TARGETS[activeState].path
    return
  }
  const interpolate = interpolatePath(from.current, MORPH_TARGETS[activeState].path)
  const controls = animate(0, 1, {
    duration: MORPH_TARGETS[activeState].duration,
    ease: resolveEase(MORPH_TARGETS[activeState].ease),
    onUpdate: (t) => setPath(interpolate(t)),
    onComplete: () => { from.current = MORPH_TARGETS[activeState].path },
  })
  return () => controls.stop()
}, [activeState, gate.allowLogoMotion])
```
- `aria-hidden={decorative || undefined}`, `role={decorative ? undefined : 'img'}`, `aria-label={title ?? 'Spargs'}`, `data-brand-state={activeState}`, `data-animated={String(gate.allowLogoMotion)}`.
- Keep the library's 9 variants and 8 themes; `ambient`/glass variants degrade to the monogram geometry with the theme colours.
- Import `animate` from `motion/react` and `interpolatePath` from `d3-interpolate-path`.

- [ ] **Step 4: Port the brand keyframes**

Create `frontend/src/styles/spargs-brand.css` with:
- `@keyframes spargs-shimmer` + `.spargs-shimmer-track` (translating highlight, not background-position).
- `@keyframes spargs-sunrise-bar` + `.spargs-bar-pulse`.
- `@keyframes spargs-shake` + `.spargs-input-shake`.
- `@keyframes spargs-particle-burst` + `.spargs-wishlist-particle`.
- Reduced-motion and `[data-low-end="true"]` overrides that set `animation: none` and `transform: none`.

Import it in `globals.css` after `brand.css`.

- [ ] **Step 5: Replace the Canna logo call sites**

Update:
- `Header.tsx`: `<SpargsLogo variant="horizontal-compact" size={120} />`
- `Footer.tsx`: `<SpargsLogo variant="horizontal-compact" size={96} theme="dark-surface" />`
- `LoginClient.tsx`: `<SpargsLogo variant="horizontal-lockup" size={180} />`
- `not-found.tsx`: `<SpargsLogo variant="primary-stacked" size={96} />`

Update the login test mock from `@/components/Logo` to `@/components/brand/SpargsLogo`, rendering a `data-testid="spargs-logo"` element.

- [ ] **Step 6: Delete the Canna logo**

Delete `frontend/src/components/Logo.tsx`, `frontend/src/components/__tests__/Logo.test.tsx`, and the entire `frontend/src/components/animated-logo/` directory (including `AnimatedLogo.test.tsx`).

- [ ] **Step 7: Run the logo and login tests**

Run:
```bash
cd frontend
npx vitest run src/components/brand/__tests__/SpargsLogo.test.tsx "src/app/(auth)/auth/login/__tests__/LoginClient.test.tsx"
```
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add frontend/src/components/brand/SpargsLogo.tsx frontend/src/components/brand/__tests__/SpargsLogo.test.tsx frontend/src/styles/spargs-brand.css frontend/src/app/globals.css frontend/src/components/Header.tsx frontend/src/components/Footer.tsx "frontend/src/app/(auth)/auth/login/LoginClient.tsx" "frontend/src/app/(auth)/auth/login/__tests__/LoginClient.test.tsx" frontend/src/app/not-found.tsx
git add -u frontend/src/components/Logo.tsx frontend/src/components/__tests__/Logo.test.tsx frontend/src/components/animated-logo
git commit -m "feat: add Spargs web logo and remove the Canna mark"
```

---

### Task 9: Add the web loaders, skeletons and async states

**Files:**
- Create: `frontend/src/components/brand/SpargsLoadingIndicator.tsx`
- Create: `frontend/src/components/brand/SpargsSkeleton.tsx`
- Create: `frontend/src/components/brand/SpargsProgressBar.tsx`
- Create: `frontend/src/components/brand/SpargsAsyncState.tsx`
- Create: `frontend/src/components/brand/__tests__/SpargsLoadingIndicator.test.tsx`
- Create: `frontend/src/components/brand/__tests__/SpargsSkeleton.test.tsx`
- Create: `frontend/src/components/brand/__tests__/SpargsProgressBar.test.tsx`
- Create: `frontend/src/components/brand/__tests__/SpargsAsyncState.test.tsx`
- Modify: `frontend/src/components/Loader.tsx`
- Modify: `frontend/src/components/__tests__/Loader.test.tsx`
- Replace every import of `CannaSpinner` (8 call sites)
- Delete: `frontend/src/components/CannaSpinner.tsx`
- Delete: `frontend/src/components/CannaEmblem.tsx`
- Delete: `frontend/src/components/__tests__/CannaSpinner.test.tsx`

**Interfaces:**
- Consumes: `BAR_PATHS`, `MARK_WIDTH`, `MARK_HEIGHT`, `toneMap`, `RetailContextKey`, `useSpargsBrand`.
- Produces:
  - `SpargsLoadingIndicator({ variant?, label?, subtitle?, color?, decorative?, className? })`
  - `SpargsSkeleton({ className? })`, `ProductCardSkeleton()`, `ListItemSkeleton()`, `OrderHistorySkeleton()`
  - `SpargsProgressBar({ progress?, stageLabel, stepText?, className? })`
  - `SpargsAsyncState({ status, context, skeletonType?, skeletonCount?, loadingLabel?, emptyTitle?, emptySubtitle?, onRetry?, onEmptyAction?, children? })`

- [ ] **Step 1: Write the failing loader test**

Create `SpargsLoadingIndicator.test.tsx`:
```tsx
import { render } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { SpargsBrandProvider } from '../SpargsBrandProvider'
import { SpargsLoadingIndicator } from '../SpargsLoadingIndicator'

vi.stubGlobal('matchMedia', () => ({ matches: false, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn() }))

describe('SpargsLoadingIndicator', () => {
  it('announces status once with the supplied label', () => {
    const { container } = render(<SpargsBrandProvider><SpargsLoadingIndicator label="Loading orders" /></SpargsBrandProvider>)
    const status = container.querySelector('[role="status"]')
    expect(status).toBeTruthy()
    expect(status!.textContent).toContain('Loading orders')
    expect(container.querySelectorAll('[role="status"]')).toHaveLength(1)
  })

  it('renders six sunrise bars', () => {
    const { container } = render(<SpargsBrandProvider><SpargsLoadingIndicator /></SpargsBrandProvider>)
    expect(container.querySelectorAll('svg path')).toHaveLength(6)
  })

  it('uses a static fill under reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    const { container } = render(<SpargsBrandProvider><SpargsLoadingIndicator /></SpargsBrandProvider>)
    expect(container.querySelector('.spargs-bar-pulse')).toBeNull()
  })
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd frontend && npx vitest run src/components/brand/__tests__/SpargsLoadingIndicator.test.tsx`
Expected: FAIL with `Cannot find module '../SpargsLoadingIndicator'`.

- [ ] **Step 3: Port the three loader primitives**

Port from `spargs-logo-library-two/src/components/brand-ui/`:
- `SpargsLoadingIndicator.tsx` — keep inline/block/fullscreen, six `BAR_PATHS`, staggered `.spargs-bar-pulse`, static opacity under reduced motion. When `decorative` is set (or `label` is empty), render the SVG with `aria-hidden="true"` and no `role="status"` so it can sit inside a caller-owned status region without a double announcement; otherwise render one `role="status"` region containing the label.
- `SpargsSkeleton.tsx` — port `SpargsSkeleton`, `ProductCardSkeleton`, `ListItemSkeleton`, `OrderHistorySkeleton`; use `gate.allowShimmer` and the `.spargs-shimmer-track` class.
- `SpargsProgressBar.tsx` — port determinate/indeterminate bar with `role="progressbar"`, `aria-valuenow`, orange gradient fill and powder track.

- [ ] **Step 4: Port the async-state orchestrator**

Port `SpargsAsyncState.tsx` with a local minimal empty state and button (do not port the whole `SpargsButton` system in this phase):
- Use `toneMap.loading/error/empty/success[context]`.
- Loading: inline indicator + skeleton grid/list.
- Error: title, subtitle, retry button calling `onRetry`.
- Empty: title, subtitle, action button calling `onEmptyAction`.
- Success: children.
- Wrap in `motion` `AnimatePresence` only when `gate.prefersReducedMotion` is false; otherwise render directly.

- [ ] **Step 5: Rewrite the Loader wrapper**

`Loader.tsx` keeps its public props (`className`, `tone`, `size`, `label`) but renders `SpargsLoadingIndicator` with `variant="inline"` or `block` based on `size`, and owns the `role="status"` region. Update `Loader.test.tsx` to assert six bars, the status text, and no Canna classes.

- [ ] **Step 6: Replace the Canna spinner call sites**

Find them with:
```bash
cd frontend
npx rg "CannaSpinner" src
```
Replace `CannaSpinner` with `SpargsLoadingIndicator`:
- `<CannaSpinner size={40} />` → `<SpargsLoadingIndicator variant="block" label="Loading" />`
- `<CannaSpinner size={56} decorative />` → `<SpargsLoadingIndicator variant="inline" decorative />` inside the existing status wrapper
- `<CannaSpinner size={40} decorative />` → `<SpargsLoadingIndicator variant="inline" decorative />`
Update imports and any tests that asserted Canna classes. Delete `CannaSpinner.tsx`, `CannaEmblem.tsx`, and `CannaSpinner.test.tsx`.

- [ ] **Step 7: Write the skeleton and progress tests**

`SpargsSkeleton.test.tsx`:
```tsx
it('uses the shimmer class when motion is allowed', () => {
  const { container } = render(<SpargsBrandProvider><SpargsSkeleton /></SpargsBrandProvider>)
  expect(container.firstChild).toHaveClass('spargs-shimmer-track')
})
it('uses a static fill under reduced motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, media: '', addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  const { container } = render(<SpargsBrandProvider><SpargsSkeleton /></SpargsBrandProvider>)
  expect(container.firstChild).not.toHaveClass('spargs-shimmer-track')
})
```
`SpargsProgressBar.test.tsx`: determinate exposes `aria-valuenow="42"`; indeterminate omits it; the label is the accessible name.

- [ ] **Step 8: Run the loader tests**

Run:
```bash
cd frontend
npx vitest run src/components/brand/__tests__/SpargsLoadingIndicator.test.tsx src/components/brand/__tests__/SpargsSkeleton.test.tsx src/components/brand/__tests__/SpargsProgressBar.test.tsx src/components/brand/__tests__/SpargsAsyncState.test.tsx src/components/__tests__/Loader.test.tsx
```
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add frontend/src/components/brand frontend/src/components/Loader.tsx frontend/src/components/__tests__/Loader.test.tsx
git add -u frontend/src/components/CannaSpinner.tsx frontend/src/components/CannaEmblem.tsx frontend/src/components/__tests__/CannaSpinner.test.tsx
git commit -m "feat: add Spargs web loaders, skeletons and async states"
```

---

### Task 10: Remap the mobile theme to Spargs

**Files:**
- Modify: `mobile/src/theme/colors.ts`
- Modify: `mobile/src/theme/__tests__/colors.test.ts`
- Modify: `mobile/src/theme/__tests__/contrast.test.ts`
- Modify: `mobile/src/theme/__tests__/design-token-audit.test.ts`
- Create: `mobile/src/theme/__tests__/spargs-palette.test.ts`

**Interfaces:**
- Consumes: the Spargs palette from Task 5.
- Produces: `brand.*` primitives and `light`/`dark` semantic palettes keyed to Spargs; all existing token names preserved so components compile.

- [ ] **Step 1: Write the failing palette test**

Create `mobile/src/theme/__tests__/spargs-palette.test.ts`:
```ts
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { brand, light, dark, neutral } from '../colors';

const MOBILE_ROOT = join(__dirname, '..', '..', '..');

describe('Spargs mobile palette', () => {
  it('exposes the exact brand primitives', () => {
    expect(brand.primary).toBe('#00468B');
    expect(brand.orange).toBe('#F37021');
    expect(brand.orangeBright).toBe('#FF8538');
    expect(brand.charcoal).toBe('#002B5C');
    expect(brand.silver).toBe('#DDEAF6');
  });

  it('uses Spargs surfaces in both themes', () => {
    expect(light.background.primary).toBe(neutral.warm50);
    expect(dark.background.primary).toBe(neutral.dark950);
    expect(neutral.warm50).toBe('#F8FAFC');
    expect(neutral.dark950).toBe('#0A1628');
  });

  it('uses navy primary actions on light and orange primary actions on dark', () => {
    expect(light.action.primary.background).toBe('#00468B');
    expect(light.action.primary.foreground).toBe('#FFFFFF');
    expect(dark.action.primary.background).toBe('#F37021');
    expect(dark.action.primary.foreground).toBe('#002B5C');
  });

  it('has no Canna hexes in the token file', () => {
    const source = readFileSync(join(__dirname, '..', 'colors.ts'), 'utf8');
    for (const stale of ['#254B3B', '#1B3A2D', '#EFE51D', '#161614', '#F6F2E9', '#8A5B22', '#17211D', '#E5EAE1', '#101712', '#2D6A4F', '#C9C014', '#2B2B25', '#3C3A16', '#E5F1EB']) {
      expect(source).not.toContain(stale);
    }
  });

  it('has no Canna hexes in any mobile source file', () => {
    const stale = ['#254B3B', '#1B3A2D', '#EFE51D', '#8A5B22', '#161614', '#F6F2E9', '#17211D', '#E5EAE1', '#101712', '#2D6A4F', '#C9C014', '#2B2B25', '#3C3A16', '#E5F1EB'];
    const hits: string[] = [];
    function walk(dir: string) {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
        const full = join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) {
          const text = readFileSync(full, 'utf8');
          for (const hex of stale) {
            if (text.toLowerCase().includes(hex.toLowerCase())) hits.push(`${full.slice(MOBILE_ROOT.length + 1)}: ${hex}`);
          }
        }
      }
    }
    walk(join(MOBILE_ROOT, 'src'));
    expect(hits, `stale Canna hexes in mobile source:\n${hits.join('\n')}`).toEqual([]);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd mobile && npx jest src/theme/__tests__/spargs-palette.test.ts`
Expected: FAIL on the primitive values.

- [ ] **Step 3: Remap the primitives and neutrals**

In `mobile/src/theme/colors.ts`:
- `brand` becomes:
```ts
export const brand = {
  primary: '#00468B',
  primaryDark: '#002B5C',
  primaryLight: '#DDEAF6',
  midnight: '#002B5C',
  orange: '#F37021',
  orangeBright: '#FF8538',
  orangeDeep: '#C4510F',
  orangeSoft: '#FFE3D2',
  orangeStrong: '#C4510F',
  orangeFocus: '#FF8538',
  accent: '#DC2626',
  charcoal: '#002B5C',
  charcoalDeep: '#0A1628',
  yellow: '#F37021',
  silver: '#DDEAF6',
  grey: '#94A3B8',
  link: '#4C9BE8',
  success: '#0D9488',
  successSoft: '#E6F7F5',
  successStrong: '#0B7A70',
  warning: '#B45309',
  warningSoft: '#FFF4D6',
  warningStrong: '#744D00',
  error: '#DC2626',
  errorSoft: '#FDE8E7',
  errorStrong: '#B42318',
  focus: '#FF8538',
  bronze: '#F37021',
  bronzeStrong: '#C4510F',
  bronzeSoft: '#FFE3D2',
  ink: '#0A1628',
  canvas: '#F8FAFC',
  botanical: '#EDF4FB',
  moss: '#64748B',
  star: '#F37021',
  starDark: '#C4510F',
  starSoft: '#FFE3D2',
  forest: '#00468B',
  forestStrong: '#002B5C',
  forestFocus: '#FF8538',
  forestSoft: '#DDEAF6',
  forestBright: '#0B5AA8',
  forestDeep: '#002B5C',
} as const;
```
(Keep legacy keys mapped to Spargs so components compile.)

Then replace stale Canna hexes across all `mobile/src/**/*.{ts,tsx}` files (the `spargs-palette.test.ts` source-scan gate is the check). Use the same mapping as Task 6:
- `#254B3B` → `#00468B`, `#1B3A2D` → `#002B5C`, `#EFE51D` → `#F37021`, `#8A5B22` → `#C4510F`
- `#161614` → `#0A1628`, `#F6F2E9` → `#F8FAFC`, `#17211D` → `#0A1628`, `#E5EAE1` → `#DDEAF6`
- `#101712` → `#0A1628`, `#2D6A4F` → `#0D9488`, `#C9C014` → `#F37021`
- `#2B2B25` → `#002B5C`, `#3C3A16` → `#FFE3D2`, `#E5F1EB` → `#E6F7F5`

Do not touch `#DC2626` (error red). Do not touch hexes inside `__tests__` or test fixtures.
- `neutral`:
```ts
warm50: '#F8FAFC', warm100: '#F1F5F9', warm200: '#E2E8F0', warm300: '#CBD5E1',
warm400: '#94A3B8', warm500: '#64748B', warm600: '#475569', warm700: '#334155',
warm800: '#1E293B', warm900: '#0F172A', warm950: '#0A1628',
dark950: '#0A1628', dark900: '#0F1D33', dark800: '#132743', dark700: '#1B3355',
dark600: '#234066', dark500: '#334155', dark400: '#475569', dark300: '#64748B',
dark200: '#94A3B8', dark100: '#CBD5E1', dark50: '#E2E8F0', dark0: '#F8FAFC',
white: '#FFFFFF', black: '#000000',
```
- Semantic `light`/`dark`:
  - light background `paper`, surface elevated white, border `paleBlue`/`mist`.
  - light `action.primary`: background `#00468B`, foreground `#FFFFFF`, pressed `#002B5C`.
  - dark background midnight/dark surface; dark `action.primary`: background `#F37021`, foreground `#002B5C`, pressed `#C4510F` (verify contrast in Step 4).
  - status success/warning/error use the new primitives.
  - Keep the existing object shape exactly (do not rename keys). The legacy `brand.yellow` alias stays mapped to orange for compile compatibility, but no semantic action may use it after this step.

- [ ] **Step 4: Update the existing token tests**

Update the expected hexes in `colors.test.ts`, `design-token-audit.test.ts`, and `contrast.test.ts`:
- `brand.orange === '#F37021'`, `brand.orangeStrong === '#C4510F'`, `brand.orangeSoft === '#FFE3D2'`.
- `brand.primary === '#00468B'`, `neutral.warm950 === '#0A1628'`, `neutral.dark950 === '#0A1628'`.
- Replace the Canna forest contrast test with:
```ts
expect(checkContrast('#00468B', '#FFFFFF')).toBe(true);
expect(checkContrast('#F37021', '#002B5C', true)).toBe(true);
```
If the second fails, switch dark-theme action foreground to `#FFFFFF` on `#002B5C` and keep orange for accents; the test is the gate.

- [ ] **Step 5: Run the mobile theme tests**

Run:
```bash
cd mobile
npx jest src/theme/__tests__
```
Expected: PASS, including the new palette test.

- [ ] **Step 6: Commit**

```bash
git add mobile/src/theme
git commit -m "feat: remap mobile theme tokens to Spargs"
```

---

### Task 11: Add the mobile Spargs logo, state machine and loaders

**Files:**
- Create: `mobile/src/components/brand/SpargsBrandProvider.tsx`
- Create: `mobile/src/components/brand/SpargsLogo.tsx`
- Create: `mobile/src/components/brand/morphFrames.ts`
- Create: `mobile/src/components/brand/SpargsLoadingIndicator.tsx`
- Create: `mobile/src/components/brand/SpargsSkeleton.tsx`
- Create: `mobile/src/components/brand/SpargsProgressBar.tsx`
- Create: `mobile/src/components/brand/__tests__/SpargsLogo.test.tsx`
- Create: `mobile/src/components/brand/__tests__/SpargsLoadingIndicator.test.tsx`
- Create: `mobile/src/components/brand/__tests__/morphFrames.test.ts`
- Modify: `mobile/App.tsx` or the root provider tree to wrap `SpargsBrandProvider`
- Modify: `mobile/src/features/onboarding/SplashScreen.tsx`
- Modify: `mobile/src/features/onboarding/OnboardingScreen.tsx`
- Modify: `mobile/src/features/onboarding/AgeGateScreen.tsx` (temporary: it is deleted in Task 12, but it still imports `Logo` until then)
- Modify: `mobile/src/features/home/HomeScreen.tsx`
- Modify: `mobile/src/features/account/AccountScreen.tsx`
- Modify: `mobile/src/features/auth/AuthScreen.tsx`
- Modify: `mobile/src/features/checkout/CheckoutScreen.tsx`
- Delete: `mobile/src/components/shared/CannaEmblem.tsx`
- Delete: `mobile/src/components/shared/CannaSpinner.tsx`
- Delete: `mobile/src/components/shared/Logo.tsx`
- Delete: `mobile/src/components/shared/AnimatedLogo.tsx`
- Delete their tests, if present

**Interfaces:**
- Consumes: `@/brand/{geometry,tokens,morphs}`, `react-native-svg`, `react-native-reanimated`, `d3-interpolate-path`, the existing `useReducedMotion`.
- Produces:
  - `SpargsBrandProvider({ children, initialState? })`, `useSpargsBrand(): { state, previousState, setState, gate }`.
  - `SpargsLogo({ variant?, theme?, state?, size?, subBrand?, accessibilityLabel?, decorative? })`.
  - `buildMorphFrames(from, to, frameCount?) : string[]`.
  - `SpargsLoadingIndicator`, `SpargsSkeleton`, `SpargsProgressBar`.

- [ ] **Step 1: Write the failing frame test**

Create `mobile/src/components/brand/__tests__/morphFrames.test.ts`:
```ts
import { buildMorphFrames } from '../morphFrames';
import { MORPH_TARGETS } from '../../../brand/morphs';

describe('buildMorphFrames', () => {
  it('returns frameCount + 1 paths', () => {
    const frames = buildMorphFrames('idle', 'nxiba', 12);
    expect(frames).toHaveLength(13);
  });

  it('starts at the source shape and ends at the target shape', () => {
    const frames = buildMorphFrames('idle', 'nxiba', 12);
    expect(frames[0]).toContain('M');
    expect(frames[12]).toContain('M');
    expect(frames[0]).not.toBe(frames[12]);
  });

  it('returns the exact target path when the states match', () => {
    expect(buildMorphFrames('fuel', 'fuel', 4)).toEqual(
      Array.from({ length: 5 }, () => MORPH_TARGETS.fuel.path)
    );
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd mobile && npx jest src/components/brand/__tests__/morphFrames.test.ts`
Expected: FAIL with `Cannot find module '../morphFrames'`.

- [ ] **Step 3: Implement the frame builder**

Create `morphFrames.ts`:
```ts
import { getMorphInterpolator, MORPH_TARGETS, type BrandState } from '../../brand/morphs';

const cache = new Map<string, string[]>();

export function buildMorphFrames(from: BrandState, to: BrandState, frameCount = 18): string[] {
  const key = `${from}->${to}:${frameCount}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const interpolate = getMorphInterpolator(from, to);
  const frames = Array.from({ length: frameCount + 1 }, (_, i) => interpolate(i / frameCount));
  cache.set(key, frames);
  return frames;
}
```
If `from === to`, `getMorphInterpolator` returns the exact target path, so the test's equality case holds.

- [ ] **Step 4: Run the frame test to verify it passes**

Run: `cd mobile && npx jest src/components/brand/__tests__/morphFrames.test.ts`
Expected: PASS.

- [ ] **Step 5: Implement the mobile brand provider**

Create `SpargsBrandProvider.tsx`:
```tsx
import { createContext, useCallback, useContext, useMemo, useReducer, type ReactNode } from 'react';
import type { BrandState } from '../../brand/morphs';
import { useReducedMotion } from '../shared/useReducedMotion';

export interface MobileGate { prefersReducedMotion: boolean; isLowEndDevice: boolean; allowLogoMotion: boolean; allowShimmer: boolean }

export interface MobileBrandValue {
  state: BrandState;
  previousState: BrandState;
  setState: (next: BrandState) => void;
  gate: MobileGate;
}

interface BrandStatePair { state: BrandState; previousState: BrandState }

const Ctx = createContext<MobileBrandValue | null>(null);

export function SpargsBrandProvider({ children, initialState = 'idle' }: { children: ReactNode; initialState?: BrandState }) {
  const prefersReducedMotion = useReducedMotion();
  const [pair, dispatchState] = useReducer(
    (current: BrandStatePair, next: BrandState): BrandStatePair =>
      current.state === next ? current : { state: next, previousState: current.state },
    { state: initialState, previousState: initialState }
  );
  const { state, previousState } = pair;
  const isLowEndDevice = false; // native has no hardwareConcurrency/deviceMemory; revisit with expo-device in Phase 6
  const gate = useMemo<MobileGate>(() => ({
    prefersReducedMotion,
    isLowEndDevice,
    allowLogoMotion: !prefersReducedMotion && !isLowEndDevice,
    allowShimmer: !prefersReducedMotion && !isLowEndDevice,
  }), [prefersReducedMotion]);
  const setState = useCallback((next: BrandState) => dispatchState(next), []);
  const value = useMemo(() => ({ state, previousState, setState, gate }), [state, previousState, setState, gate]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSpargsBrand(): MobileBrandValue {
  const value = useContext(Ctx);
  if (!value) throw new Error('useSpargsBrand must be used inside SpargsBrandProvider');
  return value;
}
```

- [ ] **Step 6: Implement the mobile logo**

Create `SpargsLogo.tsx`:
- Use `Svg`, `Path`, `G`, `Text` from `react-native-svg`; `viewBox="0 0 280 150"`.
- Render the six `BAR_PATHS` then the morphing S path.
- For variant label blocks (`primary-stacked`, `horizontal-lockup`, `horizontal-compact`, `sub-brand-lockup`), render a `Text` wordmark with `fontFamily="serif"`, `fontWeight="800"`, `fill` from the theme. Glass variants use the monogram mark plus a translucent pale-blue badge.
- State transitions:
```tsx
const { state: liveState, previousState, gate } = useSpargsBrand();
const activeState = state ?? liveState;
const frames = useMemo(() => buildMorphFrames(previousState, activeState), [previousState, activeState]);
const progress = useSharedValue(1);
useEffect(() => {
  if (!gate.allowLogoMotion || previousState === activeState) { progress.value = 1; return; }
  progress.value = 0;
  progress.value = withTiming(1, { duration: MORPH_TARGETS[activeState].duration * 1000, easing: Easing.out(Easing.cubic) });
}, [activeState, previousState, gate.allowLogoMotion]);
const animatedProps = useAnimatedProps(() => {
  const index = Math.min(frames.length - 1, Math.max(0, Math.round(progress.value * (frames.length - 1))));
  return { d: frames[index] };
});
```
Use `Animated.createAnimatedComponent(Path)`. For `loading`, add a `strokeDasharray` draw-on when `gate.allowLogoMotion`; under reduced motion render the static target path.
- Accessibility: `accessible={!decorative}`, `accessibilityRole={decorative ? undefined : 'image'}`, `accessibilityLabel={accessibilityLabel ?? 'Spargs'}`, and `testID={`spargs-logo-${activeState}`}` so state is assertable in Jest.

- [ ] **Step 7: Implement the mobile loaders**

- `SpargsLoadingIndicator`: 6 `Path` bars; each bar gets a shared value looping opacity/scaleX with a 95 ms stagger when `gate.allowLogoMotion`; static opacity ramp otherwise. Wrap the bars in a `View` with `accessibilityLiveRegion="polite"`, `accessibilityRole="text"` and the label; set `accessible={false}` on the bars. Do not use `progressbar` for an indeterminate loader. Tests assert the label.
- `SpargsSkeleton`: `Animated.View` with a `withRepeat(withTiming(...))` translateX highlight; static `#E2E8F0` under reduced motion.
- `SpargsProgressBar`: determinate width via `withTiming`; `accessibilityRole="progressbar"`, `accessibilityValue={{ min: 0, max: 100, now }}`; indeterminate loops a 30% bar.

- [ ] **Step 8: Wrap the app and replace Canna usages**

- Wrap the root app tree (the existing `ThemeProvider`/`SessionProvider` location) in `SpargsBrandProvider`.
- Update:
  - `SplashScreen.tsx`: `<SpargsLogo variant="primary-stacked" size={180} state="loading" />` and `<SpargsLoadingIndicator label="Opening Spargs" />`.
  - `HomeScreen.tsx`, `AccountScreen.tsx`, `AuthScreen.tsx`, `OnboardingScreen.tsx`, `AgeGateScreen.tsx`: `<SpargsLogo variant="horizontal-compact" size={96} />` (Onboarding and AgeGate keep their existing layout wrappers; the gate is removed in Task 12).
  - `CheckoutScreen.tsx` and `AuthScreen.tsx` spinners: `<SpargsLoadingIndicator label="Loading" />`.
- Delete `CannaEmblem.tsx`, `CannaSpinner.tsx`, `Logo.tsx`, `AnimatedLogo.tsx` and any tests of those files.

- [ ] **Step 9: Write and run the mobile logo/loader tests**

`SpargsLogo.test.tsx`: renders with `accessibilityLabel="Spargs"`; decorative hides the label; `state="nxiba"` yields `testID="spargs-logo-nxiba"`. `SpargsLoadingIndicator.test.tsx`: label is exposed; six bars render; reduced motion removes the looping animation (assert the static opacity style).

Run:
```bash
cd mobile
npx jest src/components/brand/__tests__
```
Expected: PASS.

- [ ] **Step 10: Typecheck the mobile app**

Run: `cd mobile && npx tsc --noEmit`
Expected: no errors from the new brand components or deleted files.

- [ ] **Step 11: Commit**

```bash
git add mobile/App.tsx mobile/src/components/brand mobile/src/features/onboarding/SplashScreen.tsx mobile/src/features/onboarding/OnboardingScreen.tsx mobile/src/features/onboarding/AgeGateScreen.tsx mobile/src/features/home/HomeScreen.tsx mobile/src/features/account/AccountScreen.tsx mobile/src/features/auth/AuthScreen.tsx mobile/src/features/checkout/CheckoutScreen.tsx
git add -u mobile/src/components/shared/CannaEmblem.tsx mobile/src/components/shared/CannaSpinner.tsx mobile/src/components/shared/Logo.tsx mobile/src/components/shared/AnimatedLogo.tsx
git commit -m "feat: add Spargs mobile logo, brand state and loaders"
```

---

### Task 12: Remove the Canna age gate from web and mobile

**Files:**
- Delete: `frontend/src/components/AgeGate.tsx`
- Delete: `frontend/src/components/__tests__/AgeGate.test.tsx`
- Modify: `frontend/src/app/(auth)/layout.tsx`
- Modify: `frontend/src/app/(public)/layout.tsx`
- Modify: `frontend/src/lib/brand.ts` (drop `ageStorageKey`; keep `minimumAge` for the Phase 2 registration rewrite)
- Modify: `frontend/src/lib/__tests__/brand-tokens.test.ts` (assert no age-gate copy)
- Delete: `mobile/src/features/onboarding/AgeGateScreen.tsx`
- Delete: `mobile/src/features/onboarding/__tests__/AgeGateScreen.test.tsx`
- Modify: `mobile/src/navigation/RootNavigator.tsx`
- Modify: `mobile/src/navigation/__tests__/RootNavigator.test.tsx`
- Modify: `mobile/src/lib/storage.ts` (remove `ageVerified` key)
- Modify: `mobile/src/lib/strings.ts` (remove age-gate copy)
- Modify: `mobile/src/lib/types.ts` (remove age-gate types)

**Interfaces:**
- Consumes: the branded surfaces from Tasks 8 and 11.
- Produces: no age gate on either platform; every visitor reaches onboarding/store selection directly.

- [ ] **Step 1: Write the failing web guard**

Add to `frontend/src/lib/__tests__/brand-tokens.test.ts`:
```ts
it('has no age gate in the public or auth layouts', () => {
  for (const rel of ['src/app/(auth)/layout.tsx', 'src/app/(public)/layout.tsx']) {
    expect(read(rel)).not.toContain('AgeGate')
  }
  expect(read('src/lib/brand.ts')).not.toContain('ageStorageKey')
})
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd frontend && npx vitest run src/lib/__tests__/brand-tokens.test.ts`
Expected: FAIL on `AgeGate` and the brand keys.

- [ ] **Step 3: Remove the web age gate**

- Delete `AgeGate.tsx` and its test.
- Remove the `AgeGate` import and render from both layouts; leave the rest of each layout intact.
- Remove `ageStorageKey` from `lib/brand.ts`. Keep `minimumAge`: `RegisterClient.tsx` still uses it for the backend-enforced membership check, which is Phase 2 work. Removing it now would break registration without removing the underlying policy.
- Run `npx vitest run src/lib/__tests__/brand-tokens.test.ts`; expected: PASS.

- [ ] **Step 4: Write the failing mobile navigation test**

In `mobile/src/navigation/__tests__/RootNavigator.test.tsx`, replace the two age-gate tests with:
```ts
test('guests go straight to onboarding without an age gate', async () => {
  // existing guest/session setup
  await render(<RootNavigator />);
  expect(await screen.findByText(/onboarding/i)).toBeTruthy();
});
```
The exact onboarding text is whatever the existing Onboarding screen renders; keep the assertion to that screen's title.

- [ ] **Step 5: Run it to verify it fails**

Run: `cd mobile && npx jest src/navigation/__tests__/RootNavigator.test.tsx`
Expected: FAIL because the gate still renders.

- [ ] **Step 6: Remove the mobile age gate**

- Delete `AgeGateScreen.tsx` and its test.
- In `RootNavigator.tsx`, remove the `AgeGateScreen` import, the `ageVerified` state, the storage read effect, and the `!ageVerified` branch. The boot condition becomes `if (status === 'boot') return <SplashScreen />;`.
- Remove `ageVerified` from `STORAGE_KEYS` in `storage.ts`, the age copy from `strings.ts`, and the age types from `types.ts`.
- Update `RootNavigator.test.tsx` mocks to remove `AgeGateScreen`.

- [ ] **Step 7: Run the mobile navigation test and typecheck**

Run:
```bash
cd mobile
npx jest src/navigation/__tests__/RootNavigator.test.tsx
npx tsc --noEmit
```
Expected: PASS and no type errors.

- [ ] **Step 8: Commit**

```bash
git add -A frontend/src/components/AgeGate.tsx frontend/src/components/__tests__/AgeGate.test.tsx "frontend/src/app/(auth)/layout.tsx" "frontend/src/app/(public)/layout.tsx" frontend/src/lib/brand.ts frontend/src/lib/__tests__/brand-tokens.test.ts mobile/src/features/onboarding/AgeGateScreen.tsx mobile/src/features/onboarding/__tests__/AgeGateScreen.test.tsx mobile/src/navigation/RootNavigator.tsx mobile/src/navigation/__tests__/RootNavigator.test.tsx mobile/src/lib/storage.ts mobile/src/lib/strings.ts mobile/src/lib/types.ts
git commit -m "feat: remove the Canna age gate from web and mobile"
```

---

### Task 13: Strip residual Canna brand copy from customer surfaces

**Files:**
- Create: `scripts/__tests__/brand-copy.test.mjs`
- Modify: `frontend/src/lib/brand.ts` (already Spargs; this task removes the last Canna comments)
- Modify: every `frontend/src/app/**/page.tsx` metadata string that still says `Canna Collective`
- Modify: `frontend/src/components/Footer.tsx`, `AuthRequiredModal.tsx`, `DownloadTheApp.tsx`, `AirtimeTicker.tsx`, `CommunityBanner.tsx`, `CommunitySection.tsx`, `admin/AdminNav.tsx`, `MapContainer.tsx`, `PasswordField.tsx`, `SocialSignUpButtons.tsx`, `Loader.tsx`, `ui/color-picker.tsx`, `ui/logo-carousel.tsx`, `ui/select.tsx`
- Modify: `frontend/src/app/(public)/{about,about-contact,contact,services,products,recipes,page.tsx}`, `frontend/src/app/(public)/products/[slug]/page.tsx`, `frontend/src/app/(public)/recipes/[slug]/page.tsx`, `frontend/src/app/(public)/stores/*`, `frontend/src/app/(public)/specials/*`
- Modify: `frontend/src/app/(account)/**/page.tsx`, `frontend/src/app/(admin)/**/page.tsx`, `frontend/src/app/(auth)/**/page.tsx`, `frontend/src/app/(rider)/rider/dashboard/page.tsx`
- Modify: `frontend/src/middleware.ts` (stale `cannacollective_session` fallback)
- Modify: `mobile/src/lib/strings.ts`, `mobile/src/lib/localStores.ts`, `mobile/src/theme/colors.ts`, `mobile/src/features/orders/OrderPlacedScreen.tsx`, `mobile/src/features/rider/{RiderHomeScreen,RiderHistoryScreen,RiderOrderDetailScreen}.tsx`, `mobile/src/lib/linking.ts`
- Delete: `frontend/src/lib/canna-emblem.ts`, `mobile/src/lib/canna-emblem.ts` (unused after Tasks 8 and 11)
- Modify tests that assert the old brand name so the suite is green

**Interfaces:**
- Consumes: the logo, spinner and theme replacements from Tasks 6–12.
- Produces: no customer-facing Canna brand name, Canna domain/email/social handle, cannabis range copy, membership-gate copy or `Canna` code identifiers in shipped source.

- [ ] **Step 1: Write the failing copy gate**

Create `scripts/__tests__/brand-copy.test.mjs`:
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = ['frontend/src', 'mobile/src'];
const BANNED = [
  /Canna Collective/i,
  /cannacollective/i,
  /@cannacollective/i,
  /apps\.apple\.com\/app\/cannacollective/i,
  /com\.cannacollective/i,
  /\bCanna(Spinner|Emblem)?\b/,
  /\bmembers['’]?[- ]only\b/i,
  /\bmembers['’] collective\b/i,
  /\badults?[- ]only\b/i,
  /\bcannabis\b/i,
  /\ballocation\b/i,
];

function sourceFiles(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(full, acc);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) acc.push(full);
  }
  return acc;
}

test('no Canna brand copy remains in shipped source', () => {
  const hits = [];
  for (const rel of SRC) {
    for (const file of sourceFiles(path.join(ROOT, rel))) {
      const text = readFileSync(file, 'utf8');
      for (const re of BANNED) {
        if (re.test(text)) hits.push(`${path.relative(ROOT, file)}: ${re}`);
      }
    }
  }
  assert.deepEqual(hits, [], `Canna copy found:\n${hits.join('\n')}`);
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node --test scripts/__tests__/brand-copy.test.mjs`
Expected: FAIL with the list of files that still contain Canna copy.

- [ ] **Step 3: Apply the copy rules**

Apply these rules across the files above:
- Brand name: `Canna Collective` → `Spargs`; `Canna` used as the brand → `Spargs`.
- Domain/support: `cannacollective.club` → `spargs.co.za`; `hello@cannacollective.club` / `info@cannacollective.club` → `hello@spargs.co.za`; `careers@cannacollective.club` → `careers@spargs.co.za`.
- App-store links: remove the dead `apps.apple.com/app/cannacollective` and `play.google.com/...com.cannacollective` links; replace the download block with "The Spargs app is coming soon." (Phase 6 restores real store URLs).
- Social links: remove the Canna Instagram/LinkedIn entries; do not invent live handles. Leave a typed placeholder array with a comment that the owner supplies real handles in Phase 6, or omit the social row.
- Store placeholders (Berea/Umbilo/Phoenix): rename to `Spargs Berea`, `Spargs Umbilo`, `Spargs Phoenix`. These remain placeholder locations until the Kokstad store seed lands in Phase 2.
- Cannabis/membership copy on About, About Contact, Products, Services, Home, Recipes, Footer and AuthRequiredModal: replace with neutral Spargs retail copy, for example:
  - About: "Spargs is a family-owned SPAR retailer serving communities across the Eastern Cape and KZN."
  - Products: "Browse groceries, household essentials, Nxiba clothing and daily favourites."
  - Services: "Shop in store, order for delivery, or collect from your nearest Spargs."
  - Auth modal: "Create a free Spargs account or sign in to place your order."
- Admin/console labels: `Canna Collective` → `Spargs`; `CANNA COLLECTIVE OPS` → `SPARGS OPS`.
- Comments and identifiers: `cannacollectivePinIcon` → `spargsPinIcon`, `cannacollective-map-pin` → `spargs-map-pin`, and the `cannacollective_session` middleware fallback → `spargs_session`. Keep the `laravel_session`/`sanctum_session` fallbacks.
- Delete the unused `canna-emblem.ts` modules instead of renaming them.
- Do not rename backend database columns, API fields, or historical fixtures in this task; those are domain work. The gate only scans shipped `frontend/src` and `mobile/src`.

- [ ] **Step 4: Run the copy gate and the affected tests**

Run:
```bash
node --test scripts/__tests__/brand-copy.test.mjs
cd frontend && npx vitest run
cd ../mobile && npx jest
```
Expected: copy gate PASS; suites PASS after updating assertions that expected the old brand name.

- [ ] **Step 5: Commit**

```bash
git add scripts/__tests__/brand-copy.test.mjs frontend/src mobile/src
git commit -m "chore: strip residual Canna brand copy from customer surfaces"
```

---

### Task 14: Generate the Spargs favicon, app icons, manifest and OG image

**Files:**
- Create: `brand/assets/spargs-monogram.svg` (copied from `spargs-logo-library/public/spargs/spargs-monogram.svg`)
- Create: `brand/assets/spargs-primary-stacked.svg` (copied from `spargs-logo-library/public/spargs/spargs-primary-stacked.svg`)
- Create: `scripts/generate-icons.mjs`
- Create: `scripts/__tests__/icons.test.mjs`
- Create: `frontend/src/app/manifest.ts`
- Generated: `frontend/src/app/icon.png`, `frontend/src/app/apple-icon.png`, `frontend/src/app/opengraph-image.png`
- Generated: `frontend/public/icon.png`, `frontend/public/apple-icon.png`
- Generated: `mobile/assets/icon.png`, `mobile/assets/splash-icon.png`, `mobile/assets/android-icon-foreground.png`, `mobile/assets/android-icon-background.png`, `mobile/assets/android-icon-monochrome.png`, `mobile/assets/favicon.png`
- Modify: `mobile/app.json` (status bar and adaptive icon colours)
- Modify: `package.json` script `icons:sync`
- Modify: `frontend/package.json` (explicit `sharp` devDependency)

**Interfaces:**
- Consumes: `sharp` from `frontend/node_modules` (installed explicitly in Step 4), the two master SVGs.
- Produces: a repeatable `npm run icons:sync` that writes all platform assets at the exact sizes below.

- [ ] **Step 1: Write the failing icon-spec test**

Create `scripts/__tests__/icons.test.mjs`:
```js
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
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node --test scripts/__tests__/icons.test.mjs`
Expected: FAIL with `Cannot find module '../generate-icons.mjs'`.

- [ ] **Step 3: Copy the master SVGs**

Copy the two SVGs from `C:\Users\Acer\Documents\Software\Just\spargs-logo-library\public\spargs\` into `brand/assets/`.

- [ ] **Step 4: Install the renderer and implement the generator**

`sharp` is currently present only as a transitive dependency. Make it explicit so a fresh `npm ci` can render icons:
```bash
cd frontend && npm install -D sharp@^0.33
```

Create `scripts/generate-icons.mjs`:
```js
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
  let pipeline = sharp(readFileSync(spec.from)).resize(width, height, { fit: 'contain' });
  if (spec.solid) {
    pipeline = pipeline.flatten({ background: spec.background });
  } else if (spec.background !== 'transparent') {
    pipeline = pipeline.flatten({ background: spec.background });
  }
  await pipeline.png().toFile(abs);
}

async function main() {
  for (const spec of ICON_SPECS) await render(spec);
  console.log(`icons:sync wrote ${ICON_SPECS.length} files`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
```

Add to root `package.json`: `"icons:sync": "node scripts/generate-icons.mjs"`.

- [ ] **Step 5: Add the web manifest**

Create `frontend/src/app/manifest.ts`:
```ts
import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Spargs',
    short_name: 'Spargs',
    description: 'Groceries, Nxiba clothing and Spargs Fuel.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#002B5C',
    icons: [
      { src: '/icon.png', sizes: '512x512', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  }
}
```
The generator writes both the `app/` metadata-convention files and the `public/` copies, so `/icon.png` and `/apple-icon.png` are stable URLs for the manifest regardless of how Next versions its metadata routes.

- [ ] **Step 6: Update the mobile app colours**

In `mobile/app.json`:
- `android.androidStatusBar.backgroundColor`: `#002B5C`
- `android.adaptiveIcon.backgroundColor`: `#002B5C`

- [ ] **Step 7: Generate and verify the assets**

Run:
```bash
npm run icons:sync
node --test scripts/__tests__/icons.test.mjs
```
Expected: `icons:sync wrote 11 files`; tests PASS. Verify one file's metadata:
```bash
cd frontend && node -e "require('sharp')('src/app/icon.png').metadata().then(m=>console.log(m.width,m.height))"
```
Expected: `512 512`.

- [ ] **Step 8: Commit**

```bash
git add brand/assets scripts/generate-icons.mjs scripts/__tests__/icons.test.mjs frontend/src/app/manifest.ts frontend/src/app/icon.png frontend/src/app/apple-icon.png frontend/src/app/opengraph-image.png frontend/public/icon.png frontend/public/apple-icon.png frontend/package.json frontend/package-lock.json mobile/assets mobile/app.json package.json
git commit -m "feat: generate Spargs app icons, manifest and OG image"
```

---

## Final verification

- [ ] **Run the full gate**

```bash
npm run brand:check
npm test
npm run typecheck
npm run build
```
Expected: `brand:check ok`; all suites pass (backend may SKIP without PHP); typecheck and build clean.

- [ ] **Run a reduced-motion manual check**

In the web app, emulate `prefers-reduced-motion: reduce`, load a page with the header logo and a loading state, and confirm: no path animation, static loader bars, no shimmer, and the status label is still present in the accessibility tree.

- [ ] **Run a low-end manual check**

In DevTools, set `navigator.hardwareConcurrency` to `2` (or use a low-end device profile), reload, and confirm `document.documentElement.dataset.lowEnd === "true"`, the logo renders statically, and the shimmer is replaced by a static fill.

- [ ] **Confirm the Canna surface is gone**

```bash
node --test scripts/__tests__/brand-copy.test.mjs
```
Expected: PASS. The gate scans shipped `frontend/src` and `mobile/src`, ignores test fixtures, and fails on `Canna Collective`, Canna domains/emails/social/app IDs, `Canna` code identifiers, cannabis copy, and members-only/adults-only language. Historical backend fixtures and database identifiers are out of scope for this gate.
