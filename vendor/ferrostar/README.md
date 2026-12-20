# Vendored Ferrostar React Native SDK — 0.59.0

Ferrostar's React Native packages are **not published to any npm registry**
(the public registry returns 404 for `@stadiamaps/ferrostar-*` at `0.59.0`), so
they are built from the local upstream source checkout and vendored here as
npm tarballs. The app installs them by path (`npm install <path-to-tgz>`).

## Provenance

| Field | Value |
| --- | --- |
| Version | `0.59.0` (all three packages) |
| Upstream repo | `github.com/stadiamaps/ferrostar` |
| Upstream path (local checkout) | `C:\Users\Acer\.opensrc\repos\github.com\stadiamaps\ferrostar\main\react-native` |
| Upstream ref | `main` |
| Checkout / fetch date | `2026-11-17` (`2026-11-17T20:34:56Z`, from `C:\Users\Acer\.opensrc\sources.json`) |
| Upstream license | BSD-3-Clause |

The checkout has no `.git` metadata; the fetch date above comes from the
`.opensrc` source manifest.

## Canonical tarballs

| File | Size (bytes) | npm package |
| --- | --- | --- |
| `ferrostar-uniffi-react-native-0.59.0.tgz` | 65,963,405 | `@stadiamaps/ferrostar-uniffi-react-native` |
| `ferrostar-core-react-native-0.59.0.tgz` | 48,234 | `@stadiamaps/ferrostar-core-react-native` |
| `ferrostar-maplibre-react-native-0.59.0.tgz` | 68,757 | `@stadiamaps/ferrostar-maplibre-react-native` |

The uniffi tarball is large because it contains four `libferrostar.a` static
archives (57.9 MB / 52.3 MB / 50.6 MB / 58.1 MB for arm64-v8a / armeabi-v7a /
x86 / x86_64). These are **release-profile** archives: a debug build produced
a 110.6 MB tarball, which exceeds GitHub's 100 MB per-file limit for this
repository's remote. Upstream's own `prepublish` script also uses
`ubrn:android --release`.

These names are canonical and consumed by downstream tasks via
`npm install <repo>/vendor/ferrostar/<name>.tgz`.

## Toolchain used for the build

| Tool | Version / value |
| --- | --- |
| bun | 1.4.0 |
| Rust (`cargo`, `rustc`) | 1.95.0 |
| Rust Android targets | `aarch64-linux-android`, `armv7-linux-androideabi`, `i686-linux-android`, `x86_64-linux-android` |
| `cargo-ndk` | 4.1.2 (`cargo install cargo-ndk --locked`; required by `ubrn`) |
| JDK / `javac` | Eclipse Temurin 21.0.12.1+1 (`jdk-21.0.12.101-hotspot`) |
| Node.js | 24.20.0 |
| npm | 11.13.0 |
| Android SDK | `C:\Users\Acer\AppData\Local\Android\Sdk` (platform `android-34`, build-tools `34.0.0`) |
| Android NDK | `27.2.12479018` (side-by-side install, `android-ndk-r27c`) |

`ANDROID_HOME`, `ANDROID_SDK_ROOT`, `ANDROID_NDK_HOME` and `NDK_HOME` are
set by the build script for the build shell. `JAVA_HOME` is **not** set
unconditionally: provide a JDK 21 either in the environment (`JAVA_HOME`) or
via the script's `-JavaHome` parameter. If neither is set, the script falls
back to auto-detecting a JDK 21 under common installation roots (Eclipse
Adoptium, Java, Microsoft, Amazon Corretto, Zulu) and sets `JAVA_HOME` to it.

## Rebuild command

From the repository root (**use `-Release` to reproduce the vendored
tarballs**):

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-ferrostar-android.ps1 -Release
```

The script has three path parameters. Their defaults point at the machine
where the vendored tarballs were produced, so **on any other machine pass them
explicitly** (otherwise the command silently uses those machine-specific
defaults):

| Parameter | Default | Purpose |
| --- | --- | --- |
| `-ReactNativeDir` | `C:\Users\Acer\.opensrc\repos\github.com\stadiamaps\ferrostar\main\react-native` | Upstream bun workspace containing `uniffi`, `core` and `maplibreui`. |
| `-AndroidSdkRoot` | `C:\Users\Acer\AppData\Local\Android\Sdk` | Android SDK root containing the `ndk\` directory. |
| `-JavaHome` | none | JDK 21 to use. Without it the script uses `JAVA_HOME` if set, else auto-detects a JDK 21 under common install roots. |

Example for non-default locations:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-ferrostar-android.ps1 `
  -ReactNativeDir 'D:\src\ferrostar\react-native' `
  -AndroidSdkRoot 'D:\Android\Sdk' `
  -JavaHome 'D:\jdk-21' -Release
```

Omitting `-Release` mirrors upstream `build-android.sh` exactly (debug
profile). The script runs from the upstream `react-native` bun workspace and
mirrors upstream `scripts/build-android.sh` (with an explicit `bun install`,
and without the example-app `prebuild` step, which our app does not need):

1. `bun install`
2. `bun run --filter @stadiamaps/ferrostar-uniffi-react-native ubrn:clean`
3. `bun run --filter @stadiamaps/ferrostar-uniffi-react-native ubrn:android` (plus `--release` when `-Release` is passed)
4. `bun run --filter @stadiamaps/ferrostar-uniffi-react-native build`
5. `bun run --filter @stadiamaps/ferrostar-uniffi-react-native codegen`
6. `bun run --filter @stadiamaps/ferrostar-core-react-native build`
7. `bun run --filter @stadiamaps/ferrostar-maplibre-react-native build`

Define the two machine-specific paths once (adjust them for your machine) and
reuse them in the snippets below. `$upstream` is the parent of `react-native`
(the `main` checkout listed in Provenance above).

```powershell
$repo     = 'C:\Users\Acer\Documents\Software\2026\cannacollective'
$upstream = 'C:\Users\Acer\.opensrc\repos\github.com\stadiamaps\ferrostar\main'
```

Then, to regenerate the tarballs (run `npm pack` in each of `uniffi`, `core`,
`maplibreui`; `--ignore-scripts` prevents npm from invoking upstream's
`prepublish` script, which would try an iOS build on Windows):

```powershell
$dest = Join-Path $repo 'vendor\ferrostar'
$rn   = Join-Path $upstream 'react-native'
foreach ($p in @('uniffi','core','maplibreui')) {
  Push-Location (Join-Path $rn $p)
  npm pack --ignore-scripts --pack-destination $dest
  Pop-Location
}
# npm prefixes names with "stadiamaps-"; rename to the canonical names:
#   stadiamaps-ferrostar-uniffi-react-native-0.59.0.tgz   -> ferrostar-uniffi-react-native-0.59.0.tgz
#   stadiamaps-ferrostar-core-react-native-0.59.0.tgz     -> ferrostar-core-react-native-0.59.0.tgz
#   stadiamaps-ferrostar-maplibre-react-native-0.59.0.tgz -> ferrostar-maplibre-react-native-0.59.0.tgz
```

## Build notes / fixes required

- Upstream's root `build:android:win32` script references
  `react-native/scripts/build-android.ps1`, which is **missing** from the
  source snapshot. `scripts/build-ferrostar-android.ps1` in this repository is
  the Windows replacement.
- `ubrn build android` shells out to `cargo ndk`; `cargo-ndk` is not part of
  the declared toolchain and had to be installed separately:
  `cargo install cargo-ndk --locked`.
- The Android NDK was not present and was installed with
  `sdkmanager "ndk;27.2.12479018"` into the SDK above.
- `ubrn` formats the generated `cpp/generated/ferrostar.cpp` with
  `clang-format` only when it is on `PATH`. Without it, upstream's
  `verify-native-artifacts.mjs` fails with "could not locate the generated
  UniFFI declarations" (the unformatted file has an extra blank line before
  `namespace uniffi::ferrostar`). The build script therefore prepends the
  NDK's `toolchains/llvm/prebuilt/windows-x86_64/bin` directory to `PATH`.
- No tracked upstream file was modified. The build only generates gitignored
  artifacts (`cpp/`, `android/src/main/jniLibs/`, `lib/`, `src/generated/`, …).
- The snapshot ships a placeholder `uniffi/FerrostarRN.xcframework`
  (only `Info.plist`). `ubrn:clean` deletes it, so the build script backs it up
  and restores it. It is retained solely so the podspec references a valid
  path and the upstream verifier's existence check passes.

## iOS status

**iOS artifacts are not generated or verified here.** This build runs on
Windows with no Xcode toolchain: `ubrn:ios` is not executed and no
`FerrostarRN.xcframework` binary is produced. The xcframework in the tarball
is the upstream placeholder described above. iOS integration must be built and
verified separately on macOS before shipping an iOS target.

## Verification

Native artifacts are checked after the build with upstream's verifier:

```powershell
cd (Join-Path $upstream 'react-native\uniffi') # $upstream as defined above
node scripts/verify-native-artifacts.mjs
# Verified 218 UniFFI symbols across 4 Android ABIs and the iOS framework.
```

Also asserted present and non-empty: `uniffi/cpp/generated/ferrostar.cpp`,
the four `uniffi/android/src/main/jniLibs/<abi>/libferrostar.a` archives,
`uniffi/lib/`, `uniffi/src/generated/`, `core/lib/` and `maplibreui/lib/`.
Each `.tgz` was checked with `tar -tf`; the uniffi tarball contains
`package/android/`, `package/cpp/`, `package/FerrostarRN.xcframework/`,
`package/FerrostarUniffiReactNative.podspec`, `package/src/generated/` and
`package/lib/` (npm tarballs are rooted at `package/`).
