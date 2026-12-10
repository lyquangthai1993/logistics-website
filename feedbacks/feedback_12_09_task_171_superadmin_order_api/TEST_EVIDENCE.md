# SUPER_ADMIN MVP — Test Evidence

**Execution date:** 2026-12-10  
**Environment:** local frontend `http://localhost:4000`; local backend `http://127.0.0.1:4012`; disposable PostgreSQL clone `logistics_tms_superadmin_regression_20261210`. Test fixtures are synthetic. The source `logistics_tms_core_devcopy_20261203`, Railway Dev, and Production were not modified.

## Final Playwright run

Command:

```powershell
$env:PLAYWRIGHT_BASE_URL='http://localhost:4000'
$env:API_URL='http://127.0.0.1:4012'
npx playwright test -c e2e/admin-interventions.local.config.ts
```

Result: **4 passed, 0 failed, 19.9 seconds**, one worker.

| Test | Evidence covered | Result |
|---|---|---|
| SUPER_ADMIN can inspect and audit one order, trip and inventory transaction | Empty lookup state, order + related trip/transaction, required field markers, preview before/after, audit snapshots, 1024px page overflow | PASS |
| Status transitions and trip/inventory edits, soft delete, restore and audit work | Order transition and force-set as separate actions; trip field edit and force-set; transaction edit, soft-delete, restore; audit history and snapshots | PASS |
| Non-admin access is denied and validation errors are localized | WAREHOUSE_MANAGER cannot open admin page; intervention API returns 403; short reason returns 422 with localized validation; request without token was confirmed 401 in the earlier API check | PASS |
| Applying after a stale preview uses the latest saved values | Preview target 6; concurrent intervention changes value to 5; stale requested value then applies to current row; audit before=5/after=6; negative INBOUND quantity returns 422 | PASS |

Focused timing rerun of the stale-preview test: **1 passed, 805ms**. The order-field PATCH completed in **42ms**, under the test's 8-second limit. The value is measured for this local clone run and is not a general production latency guarantee.

Cross-audit command:

```powershell
node scripts/e2e-auditor.mjs frontend/e2e/admin-interventions.local.spec.ts
```

Result after the test additions: **50/50, PASS, 4 tests, 57 assertions**.

Backend build: `npm run build` in `backend/` completed successfully after the DTO and refresh changes.

## Artifacts

- Playwright spec: [`admin-interventions.local.spec.ts`](../../../frontend/e2e/admin-interventions.local.spec.ts)
- Isolated Playwright config: [`admin-interventions.local.config.ts`](../../../frontend/e2e/admin-interventions.local.config.ts)
- Synthetic UI screenshot: [`superadmin-interventions-synthetic.png`](./superadmin-interventions-synthetic.png)
- Playwright trace for the one passing current run is not generated because traces are retained on failure. Earlier failed-run traces are diagnostic artifacts only and must not be presented as passing evidence.

## Tested limitations

- The suite verifies targeted success, rejection, role, validation and stale-preview behaviours for the intervention API. It does not exercise every backend route at runtime; see [`API_AUDIT.md`](./API_AUDIT.md) for the controller inventory and static audit boundary.
- Audit failure rollback is not fault-injected in this run. The database trigger's append-only guard was observed to reject an attempted audit mutation in the isolated clone; this was not a transactional rollback test.
- The initial empty-lookup prompt and API validation/refusal states are covered. A dedicated loading-indicator assertion, full cross-browser coverage, and Cloud Dev gates were not run.
- A failed attempt to recreate a disposable test clone exposed one orphan user photo reference in its source copy. That orphan was nulled only in the disposable clone before its foreign-key constraint was restored. The source local database remained untouched.
