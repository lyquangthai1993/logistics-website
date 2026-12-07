# Task 168 — Speed up warehouse outbound order lookup

> **Thời gian ghi nhận**: 07/12/2026
> **Người báo cáo**: Logistics Operations
> **Phạm vi tác động**: Backend API and outbound warehouse order entry

## Problem

The Railway Dev trace `2ca0e268161d4d48a9d94b2663132bb9` showed about 9.3 seconds end-to-end and 9.0 seconds in the backend for an order-code lookup. The general warehouse list path ran broad wildcard search, status-counter calculations, and grouped-list work. Pasting multiple codes caused sequential browser requests.

## Backend

- [x] Add an exact multi-code path for `OUTBOUND_LOOKUP`; skip tab-counter queries and limit results to requested codes. (`backend/src/orders/warehouse.service.ts`, `backend/src/orders/warehouse.controller.ts`)
- [x] Preserve hub scope, stock calculations, and eligibility rules in the exact lookup path.
- [x] Merge backend PR [#111](https://github.com/lyquangthai1993/logistics-website-backend/pull/111) into `dev`.

## Frontend

- [x] Batch pasted outbound order codes into one API request. (`frontend/src/features/warehouse/components/warehouse-editable-grid.tsx`)
- [x] Add a Playwright API test for exact multi-code behavior and response timing. (`frontend/e2e/outbound-order-lookup-performance.spec.ts`)
- [x] Merge frontend PR [#180](https://github.com/lyquangthai1993/logistics-website-frontend/pull/180) into `dev`.

## Verification

- [x] Backend build and frontend TypeScript check pass.
- [x] Local Playwright API regression passes. Five batch response times: 35, 25, 23, 23, 25 ms (p50 25 ms); the local Hưng Yên dataset had no eligible outbound stock for the sampled code, and the exact path returned an empty result.
- [x] E2E auditor passes at 50/50 with zero auto-fails.
- [x] Railway Dev backend and frontend deployments are `SUCCESS`, active, and match their merged commits; backend health returns HTTP 200.
- [x] Dev Playwright API regression passes. Five batch response times for `LKN2612-0044` plus a non-matching code: 84, 82, 84, 73, 88 ms (p50 84 ms). The exact stored order returns one matching row; no near-match is returned.

## Findings

- Baseline trace: frontend-visible response 9,283 ms; backend endpoint response 9,032 ms.
- Cloud Dev exact lookup after merge: batch response p50 84 ms, returning the eligible order for Hưng Yên.
