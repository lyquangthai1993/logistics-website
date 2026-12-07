# Warehouse on-hand metrics with outbound draft reservations

Date: 2026-12-07

## Root cause

The warehouse order list prepared per-order remaining weight and volume using `effectiveHubStock`. That value subtracts pending outbound draft reservations from physical ledger stock. When a draft reserved every package, the order still had one physically stored package, but the metrics were zeroed. The detail transaction history correctly retained the inbound values.

## Fix

`backend/src/orders/warehouse.service.ts` now gates on-hand weight and volume on physical ledger quantity (`hubStock`). Pending outbound reservations remain exposed through `effectiveHubStock` and pending outbound fields. The warehouse still reports zero availability to dispatch while retaining physical on-hand metrics of 210 kg and 2 m³.

No schema or database migration was required.

## Verification

- Local Playwright E2E: passed (1/1); before the fix the list returned 0 kg.
- E2E auditor: 50/50, zero Auto-FAIL findings.
- Cloud Dev Playwright E2E: passed (1/1) against the deployed backend and frontend; list, detail, and APIs retained 210 kg and 2 m³ after a full-quantity outbound draft was created.
- Railway Dev backend `001558aee141803042b5592e386821055eab5794` and frontend `ac53d7108119f587c71d099470c12a1a1ae1e071` deployments were SUCCESS and active; backend health returned HTTP 200.
- Canonical snapshot `GET /warehouse/orders/summary?hubId=99` recalculated after the E2E receipt: `quantity=9836`, `weightKg=1553`, `volumeCbm=7.98`, `orderCount=47`, `calculatedAt=2026-12-07T10:31:45.438Z`. This is 210 kg and 2 m³ above the preceding snapshot read.

## Evidence

- `screenshot_local_verified.png`
- `screenshot_cloud_dev_verified.png`

## Files

- Backend logic: `backend/src/orders/warehouse.service.ts`
- E2E regression: `frontend/e2e/125-inbound-order-metrics-roundtrip.spec.ts`
- Release workflow skill: `.agents/skills/release-dev-master-e2e/SKILL.md`
