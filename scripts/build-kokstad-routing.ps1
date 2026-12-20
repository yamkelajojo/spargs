param(
    [string]$Image = 'ghcr.io/valhalla/valhalla-scripted:latest'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$extract = Join-Path $root 'assets/maps/kokstad.osm.pbf'
$output = Join-Path $root '.scratch/kokstad-routing'

if (-not (Test-Path -LiteralPath $extract -PathType Leaf)) {
    throw "Kokstad extract not found at $extract"
}
& docker info --format '{{.ServerVersion}}' | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Start Docker before building the local Kokstad graph.' }

New-Item -ItemType Directory -Force -Path $output | Out-Null
$build = 'mkdir -p /custom_files/tiles && valhalla_build_config --mjolnir-tile-dir /custom_files/tiles --mjolnir-tile-extract /custom_files/tiles > /custom_files/valhalla.json && valhalla_build_tiles -c /custom_files/valhalla.json -e build /data/kokstad.osm.pbf && valhalla_build_tiles -c /custom_files/valhalla.json -s enhance /data/kokstad.osm.pbf'
& docker run --rm --pull=never -m 3500m --mount "type=bind,source=$extract,target=/data/kokstad.osm.pbf,readonly" --mount "type=bind,source=$output,target=/custom_files" $Image /bin/sh -c $build
if ($LASTEXITCODE -ne 0) { throw 'Kokstad graph build failed. Check the Docker output.' }
Write-Output "Local graph written to $output"
