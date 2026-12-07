# Fix warehouse on-hand metrics when outbound drafts reserve stock

> **Màn hình liên quan**: Warehouse Orders list, order detail, inbound receipt, warehouse summary snapshot
> **Trạng thái**: Backend fix deployed and Cloud Dev E2E passed; waiting for the scheduled warehouse snapshot to recalculate

## Root cause

The warehouse order aggregation used `effectiveHubStock` (physical on-hand quantity minus pending outbound draft reservations) as the gate for on-hand weight and volume. When a draft reserved every package, quantity remained physically in the hub ledger while the displayed weight and volume were forced to zero.

## Tasks

- [x] Reproduce with an E2E flow that receives 1 package (210 kg, 2 m³) and creates a pending outbound draft for the full quantity.
- [x] Change warehouse order metrics to use physical ledger stock for on-hand weight and volume; keep reserved availability in `effectiveHubStock` and pending outbound fields.
- [x] Verify list and detail metrics with the targeted local Playwright E2E.
- [x] Merge the backend and frontend PRs to Dev, verify Railway cutover, and pass the Cloud Dev E2E.
- [x] Verify that the canonical Warehouse Orders snapshot recalculates after deployment and record its `calculatedAt`.
