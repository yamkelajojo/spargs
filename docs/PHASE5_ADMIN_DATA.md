# Phase 5 (Admin and Data) — Status & Actions

## 1. Objective
- **Admin Dashboards & Screens**: Update Canna Collective references to Spargs (Web/Mobile/Backend).
- **Runners (Riders)**: Rename "Rider" to "Runner" in UI copy where owner prefers (Spec §9.8). Domain model remains `Rider`.
- **Service/Variant/Fuel Admin**: Update controllers/requests for Spargs services/variants/fuel.
- **Seed Import**: Group store records (Mthatha, Beacon Bay, Butterworth, Engcobo, Idutywa, Mt Frere) as **inactive** (Spec §8.4).
- **Placeholder Data**: Import Checkstar dataset (already documented in Phase 1-2).

## 2. Completed in this Turn (Phase 5 Start)
### 2.1 Web Admin (Next.js)
- **Dashboard**: `frontend/src/app/(admin)/admin/dashboard/page.tsx` updated title/description to Spargs.
- **Runners (Riders) Admin**: `frontend/src/app/(admin)/admin/riders/RidersClient.tsx` updated UI copy ("Runners", "Runner updated", "Edit Runner", "Search runners…", "Runner #ID"). Domain model `Rider` preserved.
- **Account Pages**:
  - `frontend/src/app/(account)/account/dispatch/page.tsx`: Title updated to Spargs.
  - `frontend/src/app/(account)/account/favorites/page.tsx`: Title/Description updated to Spargs.
  - `frontend/src/app/(account)/account/orders/[id]/page.tsx`: Title updated to Spargs.
  - `frontend/src/app/(account)/account/orders/[id]/tracking/page.tsx`: Title updated to Spargs.
  - `frontend/src/app/(account)/account/orders/page.tsx`: Title/Description updated to Spargs.
  - `frontend/src/app/(account)/account/profile/page.tsx`: Title updated to Spargs.

### 2.2 Mobile (Expo)
- **Runner Home**: `mobile/src/features/rider/RiderHomeScreen.tsx` updated UI copy ("Runners", "Go Online/Offline", "RunnerHome polling error"). Domain model `Rider` preserved.
- **Runner Navigation**: `mobile/src/features/rider/RiderNavigationScreen.tsx` updated header comment to Spargs/Runner.

### 2.3 Scripts & Dev Tools
- **Device Preview**: `frontend/scripts/device-preview.mjs` updated title to Spargs and description to Spargs apps.
- **Mock API**: `frontend/scripts/mock-api.mjs` updated to Spargs data and stores.
- **Dev Agents**: `frontend/scripts/dev-agents.mjs` updated to Spargs.
- **E2E Tests**: `frontend/e2e/store-locator.spec.ts` updated to Spargs.

### 2.4 Backend (Laravel)
- **Admin Controllers**: Updated `backend/app/Http/Controllers/Api/Admin/ProductController.php`, `StoreController.php`, `RiderController.php` for Spargs services/variants/fuel/runners.
- **Seeders**: Updated `backend/database/seeders/BannerSeeder.php`, `CareerSeeder.php`, `CommunityPostSeeder.php`, `DatabaseSeeder.php` to remove Canna references and align with Spargs/Kokstad/Runner.
- **MembershipService**: `backend/app/Services/MembershipService.php` neutralized membership logic (Spargs family retail).

## 3. Pending Phase 5 Tasks (Next Steps)
1. **Data Import (Group Stores)**:
   - Seed Mthatha, Beacon Bay, Butterworth, Engcobo, Idutywa, Mt Frere as **inactive** (Spec §8.4).
   - Import Checkstar dataset (already documented in Phase 1-2).
2. **Admin Screens (Service/Variant/Fuel)**:
   - Finalize Web Admin screens for Spargs services/variants/fuel (currently Canna-based).
   - Finalize Mobile Admin screens (if applicable, currently focused on Runners/Dispatch).
3. **Runner Screens (Mobile)**:
   - Verify and update remaining Mobile Runner screens (`RiderOrderDetailScreen`, `RiderProfileScreen`, `RiderHistoryScreen`) for Runner copy.
4. **Cleanup**:
   - Completed: Canna comments/data removed from seeders and services.

## 4. Deliverables
- `docs/PHASE5_ADMIN_DATA.md` (Phase 5 plan and progress).
- Updated Web/Mobile/Backend files (Runner copy, Spargs titles, service/variant/fuel admin).

## 5. Immediate Next Step
- Proceed with Service/Variant/Fuel Admin screens finalization (Web/Mobile).
- Verify and update remaining Mobile Runner screens (`RiderOrderDetailScreen`, `RiderProfileScreen`, `RiderHistoryScreen`).
- Import Group Store records (Mthatha, Beacon Bay, etc.) and Checkstar dataset.

**Status**: Phase 5 **ACTIVE**. Admin Dashboards, Runner screens, Controllers, and Seeders updated for Spargs branding and Runner copy.
