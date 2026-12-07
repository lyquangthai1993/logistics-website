# Warehouse stock metrics and outbound draft reservations

Date: 2026-12-07

## Risk point and root cause

For order `DTD2612-0009`, the inbound record and active ledger were correct: one package, 210 kg, and 2 m³. The grouped Warehouse Orders row showed the correct package count but zero weight and volume because the fallback aggregation subtracted the full-quantity pending outbound draft allocation from physical on-hand metrics. Package count followed a separate calculation, so it remained correct.

Physical on-hand stock and dispatch availability are distinct measures. A pending outbound draft reserves dispatch capacity and may set `effectiveHubStock` to zero; it does not remove physical goods. Only completed outbound or transfer transactions reduce physical ledger weight and volume.

## Invariant recorded

- Do not subtract pending outbound draft weight or volume from Warehouse Orders on-hand metrics.
- Keep draft reservation values and `effectiveHubStock` available as separate dispatch metrics.
- If detail/ledger values are correct but the grouped list row is wrong, inspect the grouped `GET /warehouse/orders` aggregation before changing order master data.

This risk point is recorded in `AGENTS.md` and `.agents/skills/order-audit-agent/SKILL.md`.

## Regression tests

- `frontend/e2e/125-inbound-order-metrics-roundtrip.spec.ts`: creates one package at 210 kg / 2 m³, creates a full-quantity outbound draft, then asserts the grouped API, list row, and detail remain 1 package / 210 kg / 2 m³ while `pendingOutboundQuantity=1` and `effectiveHubStock=0`.
- `backend/src/orders/warehouse-order-group-metrics.spec.ts`: covers grouped fallback aggregation with the full-quantity pending draft.

## Verification

- Focused backend Jest: 1/1 passed; backend build passed.
- Local Playwright E2E: 1/1 passed.
- Cloud Dev Playwright E2E: 1/1 passed; E2E auditor 50/50, zero Auto-FAIL findings.
- Production backend PR #116 merged; Railway deployment `702d12cd499d0f0ac4501e372b4f618f17cc7cb4` was `SUCCESS` and active.
- Production UI now shows `DTD2612-0009` as 1 / 1 package, 210 kg, and 2 m³.
- No database repair or schema migration was needed.

## Evidence

- `screenshot_cloud_list_fix_verified.png`
- `screenshot_cloud_detail_fix_verified.png`
- `screenshot_local_verified.png`

## Key files

- Backend fix: `backend/src/orders/warehouse.service.ts`
- Backend test: `backend/src/orders/warehouse-order-group-metrics.spec.ts`
- E2E test: `frontend/e2e/125-inbound-order-metrics-roundtrip.spec.ts`
