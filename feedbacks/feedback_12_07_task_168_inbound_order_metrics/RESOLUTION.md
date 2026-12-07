# Warehouse on-hand metrics with outbound draft reservations

Date: 2026-12-07

## Root cause

The warehouse order list prepared per-order remaining weight and volume using `effectiveHubStock`. That value subtracts pending outbound draft reservations from physical ledger stock. When a draft reserved every package, the order still had one physically stored package, but the metrics were zeroed. The detail transaction history correctly retained the inbound values.

## Fix

`backend/src/orders/warehouse.service.ts` now gates on-hand weight and volume on physical ledger quantity (`hubStock`). Pending outbound reservations remain exposed through `effectiveHubStock` and the pending outbound fields, so available-to-dispatch stock remains zero while physical on-hand metrics remain 210 kg and 2 m³.

No schema or database migration was required.

## Verification

- Local Playwright E2E: passed (1/1); the same test failed before the fix because the list returned 0 kg.
- E2E auditor: 50/50, zero Auto-FAIL findings.
- Cloud Dev Playwright E2E: passed (1/1) against the deployed backend/frontend; the UI list, detail, and APIs retained 210 kg and 2 m³ after creating a full-quantity outbound draft.
- Railway backend commit `001558aee141803042b5592e386821055eab5794` and frontend commit `ac53d7108119f587c71d099470c12a1a1ae1e071` were both SUCCESS and active; backend health returned HTTP 200.
- The canonical `GET /warehouse/orders/summary?hubId=99` snapshot returned `quantity=9836`, `weightKg=1343`, `volumeCbm=5.98`, `orderCount=47`, with `calculatedAt=2026-12-07T10:15:27.669Z`. The `WAREHOUSE_HUB_ORDER_TOTALS` job was enabled but still `RUNNING` (`lastRunAt=2026-12-07T10:24:36.673Z`) at the latest read. Snapshot refresh verification remains pending; no unrelated sync endpoint was used.

## Evidence

- `screenshot_local_verified.png`
- `screenshot_cloud_dev_verified.png`

## Files

- Backend logic: `backend/src/orders/warehouse.service.ts`
- E2E regression: `frontend/e2e/125-inbound-order-metrics-roundtrip.spec.ts`
- Release workflow skill: `.agents/skills/release-dev-master-e2e/SKILL.md`
