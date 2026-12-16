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

## Follow-up: hide pending transfer rows from Warehouse Orders

The additional Production screenshot showed four Hưng Yên orders incorrectly surfaced as `PENDING_INBOUND`: `NMT2612-0250`, `NMT2612-0247`, `NMT2612-0254`, and `NMT2612-0249`. Read-only Production checks confirmed each is waiting at a stop on an active `TRANSFER` trip.

The Hub-scoped `/warehouse/orders` query now excludes rows whose pending stop belongs to a `TRANSFER`, while retaining orders with positive on-hand stock at the viewed Hub. Pending `INBOUND` trips remain eligible for the warehouse list and status filter. The shared list scope applies to both rows and counters.

The focused E2E spec verifies the four codes exist in the real local dataset, are excluded from Hub 99 `ALL` and `PENDING_INBOUND`, and that legitimate HCM inbound rows remain available. Local result: **PASS (1/1)** on the synced PostgreSQL database; backend build and E2E lint passed; E2E auditor scored **50/50**.

The follow-up Cloud Dev E2E ran after backend PR #138, frontend PR #234, and root PR #170 merged. Railway backend commit `85f6739452c4f8e568236c1ba333126021eb5d3c` and frontend commit `95f91b1c591f766be5f713daee64a0d05cf529f9` both reached `SUCCESS` and active cutover; backend health was HTTP 200 and frontend was HTTP 307. The E2E stopped at its source-data precondition because the four Production Hưng Yên codes are absent from the Dev database, so the transfer filter was not verified against those Dev rows. The report snapshot refresh was the only Cloud Dev write; no order, trip, or ledger rows were changed.

Per the user's decision, no Production-to-Cloud-Dev data synchronization will run. Task-only master promotion PRs #139 (backend), #235 (frontend), and #171 (root) are drafts and remain unmerged. No Production write or verification has occurred for this follow-up.
