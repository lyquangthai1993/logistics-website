# Warehouse draft and expected inbound parity fix

**Status:** Local implementation verified. Cloud Dev verification and release remain pending.
**Date:** 2026-12-16
**Feedback:** Rename “Dự kiến nhập kho” to “Đơn nháp” and exclude pending inbound transfers from the draft group.

## Root cause

The four initially mismatched codes were split across two classification defects:

- `NMT2612-0110`, `PML2612-0094`, and `PML2612-0095` were completed at Hub 99 but had unreceived `INBOUND` trips pending at HCM (`SD2921` / `SD2924`). `OperationalLedgerService.hubStatusSql()` incorrectly classified these pending inbound rows as `DRAFT`.
- `DFT51-8863` was a draft owned by closed Hub 3, with HCM only as its destination and no trip. The HCM warehouse list included it in the DRAFT tab because it fell back to the global status instead of requiring local Hub ownership.

After syncing current Production data into localhost, seven additional rows from pending inbound trips (`SD3484` / `SD3485`) showed the same classification defect.

## Changes

- Pending inbound trips now resolve to `PENDING_INBOUND`, ahead of draft-like global statuses.
- Hub-scoped DRAFT filtering now requires the order's current or origin Hub to be the selected Hub.
- Regional dispatch snapshots count local draft orders and exclude unreceived inbound trips.
- The report label is now “Đơn nháp” in the chart, tabs, warning text, and Excel export.
- `scripts/railway-db-sync.mjs` now serializes PostgreSQL ARRAY and JSON/JSONB columns according to the target schema, supports HTTP health checks for localhost, and logs the actual destination endpoint.

## Verification

- Production data was synchronized to PostgreSQL localhost at `127.0.0.1:15432`. The engine backed up the previous local database first; all 22 table row-count checks passed. Backend localhost health returned HTTP 200. No schema change was made.
- `frontend/e2e/task-179-warehouse-draft-report-parity.spec.ts`: **PASS** on real local PostgreSQL data. Snapshot `calculatedAt` was shown as 18:51 on 2026-12-16. Snapshot draft codes matched the HCM warehouse live DRAFT endpoint; live `PENDING_INBOUND` codes were present separately and did not overlap either draft set.
- Evidence: [screenshot_01_local_verified.png](./screenshot_01_local_verified.png), showing non-empty real HCM inventory and the synchronized report snapshot.
- `frontend/e2e/119-regional-dispatch-report.spec.ts`: **FAIL** because its fixture assumption requires at least one HCM order in the unassigned region, while current Production data has zero. This data-dependent failure was recorded without fabricating rows.
- Cloud Dev E2E, PR creation, merge, and deployment have not been performed.

## Changed source files

- `backend/src/orders/admin-reports.service.ts`
- `backend/src/orders/operational-ledger.service.ts`
- `backend/src/orders/warehouse.service.ts`
- `frontend/src/features/admin-reports/components/super-admin-regional-dispatch-table.tsx`
- `frontend/e2e/119-regional-dispatch-report.spec.ts`
- `frontend/e2e/task-179-warehouse-draft-report-parity.spec.ts`
- `scripts/railway-db-sync.mjs`
## Verification update — 2026-12-16

The earlier note that E2E 119 failed is superseded by the final local run: `frontend/e2e/119-regional-dispatch-report.spec.ts` and `frontend/e2e/task-179-warehouse-draft-report-parity.spec.ts` both pass on the Production-synced local PostgreSQL dataset (2/2). The regional-dispatch spec now treats zero unassigned HCM orders as a valid data-dependent state while retaining the real-data non-empty order assertion. Both E2E auditor runs scored 50/50 with zero auto-fails. Frontend production build passed in the pre-push hook. Backend PR #135 and frontend PR #231 were merged to Dev; root PR and Cloud Dev verification remain pending.

## Cloud Dev release verification — 2026-12-16

- Root PR #167 merged after backend PR #135 and frontend PR #231.
- Railway Dev backend deployment `fbcac31a02ac3c24344038791224ed951e71d699` and frontend deployment `85de6cea0fe4aa26ded6ec456b3f432c1ba12a0a` both reached `SUCCESS`; each latest deployment ID matched the active deployment ID.
- Health checks: backend `/api/v1/health` returned HTTP 200; frontend returned HTTP 307 to `/auth/sign-in`.
- Cloud Dev Playwright: `119-regional-dispatch-report.spec.ts` and `task-179-warehouse-draft-report-parity.spec.ts` **PASS (2/2)**.
- Cloud screenshot: [screenshot_02_cloud_verified.png](./screenshot_02_cloud_verified.png). Local screenshot retained separately as [screenshot_01_local_verified.png](./screenshot_01_local_verified.png).

## Dev database reconciliation — 2026-12-16

Hub scope: Andromeda Hub - HCM (`hubId=1`), report date `2026-12-16`, snapshot `calculatedAt=2026-12-16T12:25:42.089Z` (19:25:42 GMT+7).

- **Regional report API/snapshot:** all five regions have `draftOrderCount=0` and empty `draftOrderCodes`.
- **Warehouse API:** `GET /warehouse/orders?status=DRAFT&groupBy=orderCode&isExport=true&limit=1000` returned `meta.total=0`, `meta.draftCount=0`, and no draft order codes.
- **Database source recomputation:** applying the report's order ownership, draft-like status, report date, and unreceived-inbound exclusion to Dev PostgreSQL returned zero HCM draft orders. Applying the warehouse Hub status rules to the active inventory ledger and inbound trip rows also returned zero.
- **Rendered UI:** after the loading state finished, the DRAFT table showed the explicit empty state and zero order-code rows. The UI, API, snapshot rows, and DB source query agree.
- **Separate pending inbound:** the HCM warehouse API returned 26 real `PENDING_INBOUND` codes, separate from DRAFT.
- **Four original examples:** `NMT2612-0110` and `PML2612-0094` are now `INBOUND` at HCM with ledger quantities 86 and 21; `PML2612-0095` has no HCM stock and an unreceived inbound trip, so it remains pending inbound. `DFT51-8863` is absent from Dev PostgreSQL, including soft-deleted rows.

The database audit also exposed a false-positive E2E UI assertion: it had counted the summary/loading rows as an order row. Frontend PR #232 corrected this by waiting for loading to finish, comparing rendered order codes against the API, and asserting the explicit empty state when the real draft set is empty. The corrected E2E passed local and Cloud Dev; both impacted Dev specs passed 2/2 and the auditor scored 50/50.

## Follow-up: hide pending transfer rows from Warehouse Orders

The additional Production screenshot showed four Hưng Yên orders incorrectly surfaced as `PENDING_INBOUND`: `NMT2612-0250`, `NMT2612-0247`, `NMT2612-0254`, and `NMT2612-0249`. Production read-only checks linked each to a pending stop on a `TRANSFER` trip.

The Hub-scoped `/warehouse/orders` query excludes rows whose pending stop belongs to a `TRANSFER`, while retaining orders with positive on-hand stock at the viewed Hub. Pending `INBOUND` trips remain eligible. The shared scope covers both rows and counters.

Local verification passed: real PostgreSQL E2E 1/1, backend build, frontend production build, and E2E auditor 50/50. Backend PR #138, frontend PR #234, and root PR #170 merged to Dev. Railway Dev backend (`85f6739452c4f8e568236c1ba333126021eb5d3c`) and frontend (`95f91b1c591f766be5f713daee64a0d05cf529f9`) deployments were `SUCCESS` and active; backend health returned HTTP 200 and frontend returned HTTP 307.

The exact-code Cloud Dev E2E did not pass: its read-only source lookup returned no `NMT2612-0250` rows because these Production orders are absent from the Dev database. The test stopped before asserting the Hub 99 filter. No Dev business orders, trips, or ledger rows were changed; the report snapshot refresh ran as part of the existing E2E. A separate business-data sync into Cloud Dev and the master merge remain pending the user's decision. No Production write or verification has been performed for this follow-up.
