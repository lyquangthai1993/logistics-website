# Resolution: Order Metric Adjustment Across Hubs

## Implemented

- Super Admin can edit package count, kg, or m³ independently. Only changed fields update; other master metrics remain unchanged.
- Each metric correction writes a signed `ADJUSTMENT` ledger transaction at the Hub explicitly selected by the editor. Metrics not edited are zero in that transaction.
- Existing inbound, outbound, and transfer invoices remain unchanged. In-place quantity edits of completed transaction rows are rejected.
- Re-submitting a receipt for an order/trip that already has an inbound invoice is rejected; the existing invoice row is not overwritten.
- Changed master fields propagate to all active same-waybill order rows. Hub order summaries refresh after commit, and the order timeline includes transactions from all active same-waybill rows with balances grouped per Hub.
- Ledger stock queries and Hub snapshots apply signed DCH deltas. DCH rows are excluded from inbound trip counts.
- No schema migration was required; the existing transaction entity supports signed values.

## Verification

- PASS: `npx jest --runInBand src/orders/orders-waybill-code.spec.ts` — 22/22 tests.
- PASS: `npx tsc --noEmit` in `backend/`.
- PASS: `npm run typecheck` in `frontend/`.
- PASS: `PLAYWRIGHT_BASE_URL=http://localhost:4000 API_URL=http://localhost:4001 npx playwright test e2e/25-master-contract-and-trip-stops.spec.ts` — 7/7 tests.
- PASS: `node scripts/e2e-auditor.mjs frontend/e2e/25-master-contract-and-trip-stops.spec.ts` — 50/50.
- PASS: Transfer receipt E2E asserts total packages, kg, and m³ remain unchanged after the hub receipt.
- PASS: `git diff --check` in root, backend, and frontend.
- Note: full-repository `node scripts/e2e-auditor.mjs` reports existing failures in unrelated E2E specs; the changed spec passes its targeted audit. No cloud deployment or E2E run was performed against Railway.

## Branch and delivery state

Root, backend, and frontend are on `feat/task-order-metric-adjustment`, based on their current `dev` branches. Pre-existing unrelated changes remain preserved and unstaged. No PR or deployment was performed.

See [TODO.md](./TODO.md) for requirements, design decisions, edge cases, and verification detail.
