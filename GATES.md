# Gates: finish routing, rider trails, and SDK 58 migration

OWNS: backend/**, frontend/**, mobile/**, scripts/verify-gate.mjs, assets/maps/**, GATES.md

Scope: the previous session's routing/trail work is complete, buildable, testable, and backed by a locally served Valhalla road graph.

- [x] G0: this ledger states outcomes that can fail
  CHECK: node C:\Users\Acer\.agents\skills\unlazy\scripts\gate-lint.mjs GATES.md
  EXPECT: LINT OK
  EVIDENCE: met — LINT OK

- [x] G1: mobile TypeScript compiles with zero errors
  CHECK: node scripts/verify-gate.mjs mobile-typecheck
  EXPECT: mobile-typecheck verification passed
  EVIDENCE: met — mobile-typecheck verification passed

- [x] G2: frontend TypeScript compiles with zero errors
  CHECK: node scripts/verify-gate.mjs frontend-typecheck
  EXPECT: frontend-typecheck verification passed
  EVIDENCE: met — frontend-typecheck verification passed

- [x] G3: full backend test suite passes
  CHECK: node scripts/verify-gate.mjs backend-tests
  EXPECT: backend-tests verification passed
  EVIDENCE: met — 507 passed (1713 assertions)

- [x] G4: routing service tests cover Valhalla routes, geometry and trace matching
  CHECK: node scripts/verify-gate.mjs routing-tests
  EXPECT: routing-tests verification passed
  EVIDENCE: met — routing-tests verification passed (Valhalla route + trace_route coverage added)

- [x] G5: rider trail endpoint and order-scoped location tests pass
  CHECK: node scripts/verify-gate.mjs rider-trail-tests
  EXPECT: rider-trail-tests verification passed
  EVIDENCE: met — rider-trail-tests verification passed (14 tests incl. trail + active-order scoping)

- [x] G6: frontend test suite passes
  CHECK: node scripts/verify-gate.mjs frontend-tests
  EXPECT: frontend-tests verification passed
  EVIDENCE: met — 627 passed

- [x] G7: mobile test suite passes
  CHECK: node scripts/verify-gate.mjs mobile-tests
  EXPECT: mobile-tests verification passed
  EVIDENCE: met — 736 passed / 3 skipped

- [x] G8: local Valhalla service returns real road routes and map-matched traces
  CHECK: node scripts/verify-gate.mjs valhalla-service
  EXPECT: valhalla-service verification passed
  EVIDENCE: met — valhalla-service verification passed (real road route + trace_route on 127.0.0.1:8002 from the Durban metro graph)

## Kokstad storefront refinements

Scope: Restrict curated address suggestions to Kokstad, replace the frontend Lucide icon system with Phosphor, add an animated product-card quantity control, and refresh the requested app-promotion surfaces without changing shared map data.

- [x] G9: web delivery suggestions and address resolution stay in Kokstad
  CHECK: npm test -- src/lib/__tests__/address-suggestions.test.ts
  EXPECT: /Test Files.*1 passed/
  CWD: frontend
  EVIDENCE: exit=0; shell=C:\WINDOWS\system32\cmd.exe; cwd=C:\Users\Acer\Documents\Software\2026\spargs\frontend; path=f192f7811523/52 entries; EXPECT=matched; output-sha256=17a0f96ef78c768756e546add66be75b172bedeae13f9a5849dcf3559e1e4a5b; output-bytes=612

- [x] G10: mobile delivery suggestions stay in Kokstad
  CHECK: npm test -- --runInBand src/lib/__tests__/addressSuggestions.test.ts
  EXPECT: Test Suites: 1 passed
  CWD: mobile
  EVIDENCE: exit=0; shell=C:\WINDOWS\system32\cmd.exe; cwd=C:\Users\Acer\Documents\Software\2026\spargs\mobile; path=f192f7811523/52 entries; EXPECT=matched; output-sha256=6351e071d9b07185aa638a4320430f03e7d838156712a548dc8b6b9a5d1501d8; output-bytes=275

- [x] G11: product cards update cart quantity through the animated stepper
  CHECK: npm test -- src/components/__tests__/ProductCard.test.tsx
  EXPECT: /Test Files.*1 passed/
  CWD: frontend
  EVIDENCE: exit=0; shell=C:\WINDOWS\system32\cmd.exe; cwd=C:\Users\Acer\Documents\Software\2026\spargs\frontend; path=f192f7811523/52 entries; EXPECT=matched; output-sha256=3b6fd59bd5e7dd7b4613e4d423fb6cf702b2b4c05ae0d7b01274f3b4c4cc77f2; output-bytes=617

- [x] G12: frontend icon imports and dependency are Phosphor-only
  CHECK: npm run check:icons
  EXPECT: Phosphor icon system verified
  CWD: frontend
  EVIDENCE: exit=0; shell=C:\WINDOWS\system32\cmd.exe; cwd=C:\Users\Acer\Documents\Software\2026\spargs\frontend; path=f192f7811523/52 entries; EXPECT=matched; output-sha256=06d530f4538ede57f9f2c08402b2e6372c349f7d1bd888f55d75cfdf63b1ccd5; output-bytes=105

- [x] G13: checkout store links and the app-promotion screen show supplied marks
  CHECK: npm test -- src/components/__tests__/AuthRequiredModal.test.tsx src/components/__tests__/DownloadTheApp.test.tsx
  EXPECT: /Test Files.*2 passed/
  CWD: frontend
  EVIDENCE: exit=0; shell=C:\WINDOWS\system32\cmd.exe; cwd=C:\Users\Acer\Documents\Software\2026\spargs\frontend; path=f192f7811523/52 entries; EXPECT=matched; output-sha256=b94f00cf9cbe19ae4faa791faa136e06c14a2d4347597ea3e26cff6b33c37fc9; output-bytes=803

- [x] G14: shared South Africa map and OSRM data remain unchanged
  CHECK: node -e "const cp=require('node:child_process');const r=cp.spawnSync('git',['status','--porcelain','--','assets/maps','valhalla-src'],{encoding:'utf8'});if(r.status!==0||r.stdout.trim()){console.error(r.stdout);process.exit(1)}console.log('Shared map and OSRM data unchanged')"
  EXPECT: Shared map and OSRM data unchanged
  EVIDENCE: exit=0; shell=C:\WINDOWS\system32\cmd.exe; cwd=C:\Users\Acer\Documents\Software\2026\spargs; path=f192f7811523/52 entries; EXPECT=matched; output-sha256=0ae54d787ebc2b38dc01f9eb639645b8ae434e5f1d12d0c820295f995ef5aa3c; output-bytes=35

- [x] G15: desktop and mobile layouts are visually checked; the hero pill is absent
  EVIDENCE: met — homepage checked at 1440px and 390px; phone preview and store marks render; mobile body width is 380px within the 390px viewport; hero pill absent.

- [x] G16: web and mobile address suggestions link to OpenStreetMap attribution and ODbL
  EVIDENCE: met — cart and saved-address suggestion lists in both apps display the ODbL credit and link to openstreetmap.org/copyright.

## Codebase gap remediation

Scope: keep production seeding safe, prevent checkout from silently using unrelated GPS coordinates, and report only active-store inventory.

- [x] G17: production seeding creates catalogue data only and no demo accounts, fake orders, or synthetic stock
  CHECK: php artisan test --filter=ProductionSeederSafetyTest
  EXPECT: Tests: 3 passed
  CWD: backend
  EVIDENCE: exit=0; shell=PowerShell; cwd=C:\Users\Acer\Documents\Software\2026\spargs\backend; EXPECT=matched; 3 passed (12 assertions)

- [x] G18: product availability responses exclude inventory belonging to inactive stores
  CHECK: php artisan test --filter=ProductAvailabilityTest
  EXPECT: Tests: 1 passed
  CWD: backend
  EVIDENCE: exit=0; shell=PowerShell; cwd=C:\Users\Acer\Documents\Software\2026\spargs\backend; EXPECT=matched; 1 passed (6 assertions)

- [x] G19: web address resolution rejects unpinned addresses instead of borrowing device coordinates
  CHECK: npm test -- "src/lib/__tests__/address-suggestions.test.ts" "src/app/(public)/cart/__tests__/CartClient.checkout.test.tsx"
  EXPECT: Test Files  2 passed
  CWD: frontend
  EVIDENCE: exit=0; shell=PowerShell; cwd=C:\Users\Acer\Documents\Software\2026\spargs\frontend; EXPECT=matched; 2 files, 25 tests passed

- [x] G20: mobile checkout validates only a saved, selected, or explicitly pinned address
  CHECK: npm test -- --runInBand "src/lib/__tests__/addressSuggestions.test.ts" "src/features/checkout/__tests__/CheckoutScreen.test.tsx"
  EXPECT: Test Suites: 2 passed
  CWD: mobile
  EVIDENCE: exit=0; shell=PowerShell; cwd=C:\Users\Acer\Documents\Software\2026\spargs\mobile; EXPECT=matched; 2 suites, 32 tests passed

- [x] G21: frontend and mobile types remain valid after the address-flow changes
  CHECK: npm run typecheck
  EXPECT: /PASS.*mobile typecheck/
  CWD: .
  EVIDENCE: exit=0; shell=PowerShell; cwd=C:\Users\Acer\Documents\Software\2026\spargs; EXPECT=matched; frontend and mobile typechecks passed

- [x] G22: the production seeder can rebuild every product image from source assets
  CHECK: php artisan test --filter=SeededCatalogueMediaTest
  EXPECT: Tests: 5 passed
  CWD: backend
  EVIDENCE: exit=0; shell=PowerShell; cwd=C:\Users\Acer\Documents\Software\2026\spargs\backend; EXPECT=matched; 5 passed (1628 assertions)

- [ ] G23: a clean checkout can seed the authorized catalogue dataset
  CHECK: git ls-files --error-unmatch products_dataset/products.json
  EXPECT: products_dataset/products.json
  CWD: .
ABANDON: G23 cannot pass until an authorized catalogue dataset is supplied. The only available dataset is an untracked Checkers Sixty60 image cache with unverified redistribution rights, so it must not be committed.
