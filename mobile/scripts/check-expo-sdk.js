#!/usr/bin/env node
// Guard: fail install/CI if expo SDK major drifts from 58.
// Keep the mobile SDK aligned with the Expo Go version on the target phone.
const fs = require('fs');
const path = require('path');

const pkgPath = path.join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const expoRange = pkg.dependencies?.expo ?? '';
// Extract major from "~58.0.13" / "^58.0.0" / "58.0.13"
const m = expoRange.match(/(\d+)\./);
const major = m ? Number(m[1]) : null;

if (major !== 58) {
  console.error(
    `\n❌ EXPO SDK PIN VIOLATION: mobile/package.json expo is "${expoRange}" (major ${major}), expected major 58.\n` +
    `   Project is pinned to SDK 58 to match the current iOS Expo Go.\n` +
    `   To intentionally upgrade: check native module support, then update package.json and app.json:sdkVersion together.\n`
  );
  process.exit(1);
}
console.log(`✓ Expo SDK pin ok: expo ${expoRange} (major 58)`);

// Also sanity-check app.json sdkVersion if present — must be exactly 58.0.0
try {
  const appJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'app.json'), 'utf8'));
  const sdkVersion = appJson.expo?.sdkVersion;
  if (sdkVersion && sdkVersion !== '58.0.0') {
    console.error(`❌ app.json expo.sdkVersion is "${sdkVersion}", expected "58.0.0" (matches the current iOS Expo Go).`);
    process.exit(1);
  }
} catch {}
