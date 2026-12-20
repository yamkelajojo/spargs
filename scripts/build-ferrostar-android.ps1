<#
.SYNOPSIS
    Build the Ferrostar React Native SDK (v0.59.0) Android artifacts from the
    local upstream source checkout and prepare the packages for `npm pack`.

.DESCRIPTION
    Upstream's root script `build:android:win32` points at
    `react-native/scripts/build-android.ps1`, which is MISSING from the source
    snapshot. This script mirrors `react-native/scripts/build-android.sh`,
    with two deltas required by our integration:

      * `bun install` is run explicitly so a fresh checkout is reproducible.
      * The example-app `prebuild` step is intentionally omitted; we build our
        own app and do not need the upstream example's native projects.

    All commands run from the upstream `react-native` bun workspace directory.
    The script fails fast on the first non-zero exit code.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File scripts/build-ferrostar-android.ps1

.EXAMPLE
    # Non-default locations: pass the workspace, SDK and JDK explicitly.
    powershell -ExecutionPolicy Bypass -File scripts/build-ferrostar-android.ps1 `
      -ReactNativeDir 'D:\src\ferrostar\react-native' `
      -AndroidSdkRoot 'D:\Android\Sdk' `
      -JavaHome 'D:\jdk-21' -Release
#>

[CmdletBinding()]
param(
    # Override these when the checkout / SDK are not in the default locations.
    [string]$ReactNativeDir = 'C:\Users\Acer\.opensrc\repos\github.com\stadiamaps\ferrostar\main\react-native',
    [string]$AndroidSdkRoot = 'C:\Users\Acer\AppData\Local\Android\Sdk',
    # Path to a JDK 21 installation. When omitted, an existing $env:JAVA_HOME
    # is used; otherwise a JDK 21 is auto-detected under common install roots.
    [string]$JavaHome,
    # Upstream's prepublish uses --release. The vendored tarballs are built
    # with -Release so they stay below GitHub's 100 MB per-file limit; the
    # default (no switch) mirrors build-android.sh exactly (debug profile).
    [switch]$Release
)

$ErrorActionPreference = 'Stop'

function Write-Step {
    param([Parameter(Mandatory = $true)][string[]]$CommandParts)
    Write-Host ('+ ' + ($CommandParts -join ' ')) -ForegroundColor Cyan
}

function Invoke-BuildStep {
    param([Parameter(Mandatory = $true)][string[]]$CommandParts)

    Write-Step $CommandParts

    # Windows PowerShell 5.1 turns *any* stderr emitted by a native command
    # into a terminating error when $ErrorActionPreference is 'Stop'. Rust and
    # cargo write progress to stderr, so relax the preference only for the
    # native invocation and enforce failure explicitly via $LASTEXITCODE.
    $previous = $ErrorActionPreference
    try {
        $ErrorActionPreference = 'Continue'
        & bun @CommandParts
        $exitCode = $LASTEXITCODE
    }
    finally {
        $ErrorActionPreference = $previous
    }

    if ($exitCode -ne 0) {
        throw ("Command failed with exit code ${exitCode}: " + ($CommandParts -join ' '))
    }
}

function Get-NdkVersionKey {
    param([Parameter(Mandatory = $true)][string]$Name)

    # NDK directories are dotted numeric versions (e.g. 27.2.12479018).
    # Build a fixed-width key from the numeric segments so sorting is numeric:
    # a lexical sort would rank "9.x" above "27.x" and "27.2" above "27.10".
    $segments = @($Name -split '[^0-9]+' | Where-Object { $_ -ne '' })
    if ($segments.Count -eq 0) {
        return ('~' + $Name) # non-numeric names sort after versioned ones
    }
    $parts = foreach ($segment in $segments) {
        '{0:D20}' -f [uint64]$segment
    }
    return ($parts -join '.')
}

# Fail early with a clear message when a required tool is missing. A native
# command-not-found error is non-terminating while $ErrorActionPreference is
# relaxed inside Invoke-BuildStep, and $LASTEXITCODE may still hold an old 0.
$requiredTools = @('bun', 'cargo', 'rustup', 'node', 'npm')
foreach ($tool in $requiredTools) {
    if ($null -eq (Get-Command -Name $tool -ErrorAction SilentlyContinue)) {
        throw "Required command '$tool' was not found on PATH; install it and re-run."
    }
}
if ($null -eq (Get-Command -Name 'sdkmanager' -ErrorAction SilentlyContinue)) {
    Write-Host 'sdkmanager not found on PATH; required SDK packages must already be installed.' -ForegroundColor Yellow
}

if (-not (Test-Path -LiteralPath $ReactNativeDir -PathType Container)) {
    throw "React Native workspace not found: $ReactNativeDir"
}
if (-not (Test-Path -LiteralPath $AndroidSdkRoot -PathType Container)) {
    throw "Android SDK root not found: $AndroidSdkRoot"
}

# --- Toolchain environment -------------------------------------------------
$env:ANDROID_HOME = $AndroidSdkRoot
$env:ANDROID_SDK_ROOT = $AndroidSdkRoot

$ndkRoot = Join-Path $AndroidSdkRoot 'ndk'
if (-not (Test-Path -LiteralPath $ndkRoot -PathType Container)) {
    throw "Android NDK directory not found: $ndkRoot"
}
$ndkVersions = @(Get-ChildItem -LiteralPath $ndkRoot -Directory |
    Sort-Object -Property { Get-NdkVersionKey $_.Name })
if ($ndkVersions.Count -eq 0) {
    throw "No Android NDK installed under: $ndkRoot"
}
# Use the highest installed NDK version (side-by-side installs), ordered by
# parsed numeric version rather than by directory name.
$env:ANDROID_NDK_HOME = $ndkVersions[-1].FullName
$env:NDK_HOME = $env:ANDROID_NDK_HOME

# `ubrn` runs `clang-format` on the generated C++ bindings when it is on PATH.
# Without it, the generated file keeps an extra blank line and upstream's
# verify-native-artifacts.mjs fails to locate `namespace uniffi::ferrostar`.
# The NDK ships a suitable clang-format; expose its toolchain bin directory.
$ndkToolchainBin = Join-Path $env:ANDROID_NDK_HOME 'toolchains\llvm\prebuilt\windows-x86_64\bin'
if (Test-Path -LiteralPath (Join-Path $ndkToolchainBin 'clang-format.exe')) {
    $env:PATH = "$ndkToolchainBin;$env:PATH"
}

if ($JavaHome) {
    if (-not (Test-Path -LiteralPath $JavaHome -PathType Container)) {
        throw "JavaHome not found: $JavaHome"
    }
    $env:JAVA_HOME = $JavaHome
}
elseif (-not $env:JAVA_HOME) {
    # Auto-detect a JDK 21 under common install roots (in priority order).
    # The original Eclipse Adoptium location is checked first so the default
    # result on an existing machine is unchanged.
    $jdkRoots = @(
        'C:\Program Files\Eclipse Adoptium',
        'C:\Program Files\Java',
        'C:\Program Files\Microsoft',
        'C:\Program Files\Amazon Corretto',
        'C:\Program Files\Zulu'
    )
    $jdk = $null
    foreach ($jdkRoot in $jdkRoots) {
        if (-not (Test-Path -LiteralPath $jdkRoot -PathType Container)) {
            continue
        }
        $jdk = Get-ChildItem -LiteralPath $jdkRoot -Directory -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -like 'jdk-21*' } |
            Sort-Object Name |
            Select-Object -Last 1
        if ($null -ne $jdk) {
            break
        }
    }
    if ($null -eq $jdk) {
        throw 'JAVA_HOME is not set, -JavaHome was not supplied, and no JDK 21 installation was found under the usual locations.'
    }
    $env:JAVA_HOME = $jdk.FullName
}

Write-Host "React Native workspace : $ReactNativeDir" -ForegroundColor Green
Write-Host "Android SDK            : $env:ANDROID_HOME" -ForegroundColor Green
Write-Host "Android NDK            : $env:ANDROID_NDK_HOME" -ForegroundColor Green
Write-Host "JAVA_HOME              : $env:JAVA_HOME" -ForegroundColor Green
Write-Host "bun                    : $(bun --version)" -ForegroundColor Green
Write-Host "Rust                   : $(cargo --version)" -ForegroundColor Green

# The upstream snapshot ships a placeholder FerrostarRN.xcframework (Info.plist
# only). `ubrn:clean` deletes it and we do not run `ubrn:ios` on Windows, so back
# it up and restore it afterwards. This keeps the packaged podspec valid and
# lets the upstream verifier's existence check pass. No iOS binary is generated
# or verified here; see vendor/ferrostar/README.md.
$xcframework = Join-Path $ReactNativeDir 'uniffi\FerrostarRN.xcframework'
$xcframeworkBackup = Join-Path ([System.IO.Path]::GetTempPath()) 'ferrostar-xcframework-backup'
$xcframeworkWasPresent = Test-Path -LiteralPath $xcframework
if ($xcframeworkWasPresent) {
    Write-Host "Backing up placeholder $xcframework" -ForegroundColor Green
    if (Test-Path -LiteralPath $xcframeworkBackup) {
        Remove-Item -LiteralPath $xcframeworkBackup -Recurse -Force
    }
    Copy-Item -LiteralPath $xcframework -Destination $xcframeworkBackup -Recurse -Force
}

Push-Location -LiteralPath $ReactNativeDir
try {
    # 1. Install workspace dependencies (fresh checkout).
    Invoke-BuildStep @('install')

    # 2. Clean stale generated Android/iOS bindings and native artifacts.
    Invoke-BuildStep @('run', '--filter', '@stadiamaps/ferrostar-uniffi-react-native', 'ubrn:clean')

    # 3. Build the Android Rust static libraries for all 4 ABIs + generate bindings.
    $androidStep = @('run', '--filter', '@stadiamaps/ferrostar-uniffi-react-native', 'ubrn:android')
    if ($Release) {
        $androidStep += '--release'
    }
    Invoke-BuildStep $androidStep

    # 4. Build the uniffi package JS/TS output with react-native-builder-bob.
    Invoke-BuildStep @('run', '--filter', '@stadiamaps/ferrostar-uniffi-react-native', 'build')

    # 5. Emit the codegen target (TurboModule specs).
    Invoke-BuildStep @('run', '--filter', '@stadiamaps/ferrostar-uniffi-react-native', 'codegen')

    # 6. Build the core package with tsup.
    Invoke-BuildStep @('run', '--filter', '@stadiamaps/ferrostar-core-react-native', 'build')

    # 7. Build the MapLibre UI package with tsup.
    Invoke-BuildStep @('run', '--filter', '@stadiamaps/ferrostar-maplibre-react-native', 'build')
}
finally {
    Pop-Location
    # `ubrn:clean` deletes the placeholder xcframework. Restore it even when a
    # later step throws; otherwise a rerun sees no placeholder and never
    # restores it, leaving the packaged podspec pointing at a missing path.
    if ($xcframeworkWasPresent -and -not (Test-Path -LiteralPath $xcframework)) {
        Write-Host "Restoring placeholder $xcframework" -ForegroundColor Green
        $parent = Split-Path -Parent $xcframework
        if (-not (Test-Path -LiteralPath $parent)) {
            New-Item -ItemType Directory -Path $parent -Force | Out-Null
        }
        Copy-Item -LiteralPath $xcframeworkBackup -Destination $xcframework -Recurse -Force
    }
}

Write-Host 'Ferrostar Android build steps completed successfully.' -ForegroundColor Green
