# Task 168 — Warehouse outbound lookup performance

## Finding

Railway trace `2ca0e268161d4d48a9d94b2663132bb9` showed the warehouse order lookup taking 9,283 ms end-to-end, including 9,032 ms in the backend endpoint. The query used the general list path, with wildcard matching, tab counter calculations, and grouped-list queries. Pasting multiple codes caused sequential lookups from the browser.

## Changes

- Backend accepts comma-separated `lookupCodes` for exact `OUTBOUND_LOOKUP` matches. It skips list tab counters and returns only the requested grouped orders, while retaining Hub scope, inventory, and eligibility calculations.
- Frontend sends the pasted order codes together in one request. Single-code outbound entry also uses exact lookup.
- No schema or database changes were needed.

## Verification

- Backend build: PASS.
- Frontend TypeScript check: PASS.
- Local Playwright API regression: PASS. Five requests with a two-code batch took 35, 25, 23, 23, and 25 ms (p50 25 ms). The local Hưng Yên test data had no eligible outbound stock for the selected code, so the correct result was empty.
- E2E auditor: PASS, 50/50, zero auto-fails.
- Railway Dev services are live on the merged commits: backend `f4099d3e8058780c9c9670903d19493472f7cc42`; frontend `d506fdf4cd815e9cbd2da30e8c0611c9e06ee65b`. Backend health returned HTTP 200.
- Dev Playwright API regression: PASS. Five requests with eligible order `LKN2612-0044` and one non-matching code took 84, 82, 84, 73, and 88 ms (p50 84 ms). Each returned exactly the eligible order; no near-match was returned.

## Pull requests

- [Backend PR #111](https://github.com/lyquangthai1993/logistics-website-backend/pull/111) — merged into `dev`.
- [Frontend PR #180](https://github.com/lyquangthai1993/logistics-website-frontend/pull/180) — merged into `dev`.

## Files changed

- `backend/src/orders/warehouse.controller.ts`
- `backend/src/orders/warehouse.service.ts`
- `frontend/src/features/warehouse/components/warehouse-editable-grid.tsx`
- `frontend/e2e/outbound-order-lookup-performance.spec.ts`
- `feedbacks/feedback_12_07_task_168_warehouse_outbound_lookup/TODO.md`
- `docs/SYSTEM_TIMELINE.md`

This task changed API and browser request behavior only. No UI screenshot was captured.
