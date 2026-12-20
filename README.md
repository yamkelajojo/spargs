# Spargs

Spargs is a family-owned, independent SPAR retailer across the Eastern Cape and KwaZulu-Natal.
This repository is the Spargs multi-service retail platform: a Laravel API, a Next.js web
storefront and an Expo mobile app, sharing one brand system and one delivery stack.

This tree is a **phase-0 scaffold**: a fresh copy of the previous working tree with the Spargs
identity, the shared map storage wired up, and the Canna visual system replaced by the Spargs
brand foundation.

## Prerequisites

- Node.js 20.19+ (and <23)
- PHP 8.2+ and Composer (for the Laravel backend)
- npm

## Setup

```bash
npm run setup
```

On first run the setup script also links the shared map data (see below).

The default database seed imports the grocery catalogue from
`products_dataset/products.json`; its product photos are served from
`backend/public/products` and match the source images in `assets/images/products`.
The catalogue JSON is a required deployment input and is not tracked in this
checkout; provide an authorized file at that path before seeding a clean deploy.
In production, `php artisan db:seed` runs only the store and catalogue seeders,
preserving existing store/product values and hiding legacy-category products. It
does not create demo accounts, fixture orders or synthetic stock; load inventory
from the retailer's actual stock data before enabling sales.

## Shared map data

`assets/maps` and `valhalla-src` are **directory junctions** (Windows) or symlinks (POSIX) to a
sibling checkout of the source working tree — they are shared, never duplicated, and are
gitignored. All code keeps repo-relative paths (`assets/maps/...`).

If the source checkout lives elsewhere, point the setup at it:

```bash
SPARGS_MAP_SOURCE=/path/to/cannacollective npm run setup
```

If the source is missing, setup prints the exact `mklink`/`ln -s` command to run manually.

## Quality gates

```bash
npm test           # repo scripts + backend + frontend + mobile suites
npm run typecheck  # tsc --noEmit for frontend + mobile
npm run build      # Next.js production build
npm run brand:check  # fails if generated brand files drift from brand/
```

## Layout

- `backend/` — Laravel 12 API (SQLite by default, Sanctum auth)
- `frontend/` — Next.js 15 App Router web app
- `mobile/` — Expo SDK 58 app (customer + rider)
- `brand/` — canonical Spargs brand tokens, geometry and morphs (single source of truth)
- `scripts/` — root Node scripts (setup, tests, brand sync/check, icon generation)
- `docs/` — engineering documentation (see `docs/README.md`)