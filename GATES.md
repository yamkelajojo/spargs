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
