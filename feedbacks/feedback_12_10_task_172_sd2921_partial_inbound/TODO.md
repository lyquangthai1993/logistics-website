# Task 172 — SD2921 partial warehouse receipt

> Recorded: 2026-12-10  
> Scope: Production warehouse inbound confirmation for SD2921, order NTC2612-0143; generalized partial receipt support.

## Root cause

- [x] The manifest row had 43 previously received packages out of 46 allocated, but the UI treated any prior receipt as fully received and removed the row from the HCM confirmation action.
- [x] The backend rejected a second inbound transaction for the same order and trip, even when the trip allocation still had an unreceived remainder.
- [x] The order's cached inbound count was not the reliable source for this partial receipt; active inbound ledger transactions and trip allocation must determine the remainder.

## Implementation

- [x] Compute remaining quantity as trip allocation minus active inbound quantities for the same order and trip.
- [x] Keep a partially received row eligible and submit only the remaining quantity from the standard inbound modal and tally flow.
- [x] Recalculate and validate the current remainder in the backend before writing; reject over-receipt and keep previous receipt transactions unchanged.
- [x] Apply the rule generally; no order-code or fixed package-count special case.

## Verification and release

- [x] Dev backend and frontend PRs merged; Railway deployments succeeded at backend `e8b25a9f10f5e2432f38477b2d339c102622c73b` and frontend `ad9010c83f3fc75e05925125ea6486fcdcf4f57f`.
- [x] Dev Playwright read-only check: SD2921 / NTC2612-0143 is the only confirmable row and the inbound confirmation button is enabled.
- [x] Production promotion PRs merged: backend #129, frontend #216, root #157. Railway deployments succeeded at backend `0c3d2f41fcd6bdfc08b4b71027d352844ae77360` and frontend `90294a56fde785d98d4dd32faea76d4fe75b5637`.
- [x] Production confirmation request was constrained to SD2921 / NTC2612-0143 / 3 packages; response invoice `PNK-HCM-2612-314`.
- [x] Post-receipt manifest reports 46 received and 0 remaining; trip receipt data reports total quantity 46.
- [x] Activity log reports `INBOUND_CONFIRMED`, quantity 3, trip SD2921, actor and timestamp.
- [x] Backend build and focused partial-receipt Jest cases passed; frontend typecheck and production-configured build passed.
