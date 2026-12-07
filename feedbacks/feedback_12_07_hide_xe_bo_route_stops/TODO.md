# Hide Level 2 Hubs from Trip Route Bars

> **Thời gian ghi nhận**: 07/12/2026
> **Phạm vi tác động**: Warehouse trip detail and inbound transfer route bars
> **Phản hồi người dùng**: The trip route should show Level 1 hubs and hide Level 2 Xe Bo stops.

## Scope

- [x] Return each trip stop's hub level from the existing manifest API in `backend/src/orders/warehouse.service.ts` and `frontend/src/features/warehouse/api/trip-manifest.ts`.
- [x] Show only Level 1 hubs in the trip detail route bar in `frontend/src/features/warehouse/components/warehouse-trip-detail-modal.tsx`.
- [x] Apply the same route display rule in `frontend/src/features/warehouse/components/warehouse-inbound-transfer-flow.tsx`.
- [x] Preserve the complete stop list for other trip operations.
- [x] Backend build succeeds on the clean feature branch.
- [x] Frontend typecheck succeeds on the clean feature branch.
- [x] Frontend lint reports 0 errors (47 existing warnings across the touched files).
- [x] Attempt local E2E preflight; backend on port 4001 did not start, so no Playwright spec ran.

## Acceptance

- Trip SD2455's route bars display its Level 1 stops and omit the Level 2 Xe Bo Huế stop.
- The API manifest still includes Level 2 stops for operational processing.

## Verification Scope

- Playwright and cloud visual checks were not run because local backend port 4001 remained unavailable after the bounded 90-second startup check.
- No Railway deployment was performed.
