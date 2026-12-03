# Task 132 — Hub Transit ETA Configuration

> **Date:** 2026-12-03
> **Status:** Implemented, locally verified, and pushed; [PR #125](https://github.com/lyquangthai1993/logistics-website/pull/125) is open and mergeable into `dev`. Merge and cloud release remain pending.
> **Branches:** `feat/task-132-warehouse-hub-transit-eta` in root, backend, and frontend.

## Delivered

- Added `hub_transit_route_config` for Super Admin managed, directed Hub-pair durations and a nullable `trip_stop.estimatedArrivalDate` snapshot.
- Added Super Admin API and configuration screen to list, create, edit, activate, and deactivate route durations.
- On source dispatch confirmation, snapshot each downstream Hub's ETA from the source Hub's route configuration and saved business dispatch date. Each destination is calculated independently; weekends count as calendar days.
- Returned ETA separately from actual receiving date and displayed the pending ETA on the receiving Hub's inbound trip list.
- Updated role matrix, database sync ordering/sequence list, db-sync instructions, codebase audit, task TODO, and system timeline.

## Verification

- Backend `npm run build`: PASS.
- Frontend `npx tsc --noEmit`: PASS.
- `npx jest --runInBand src/trips/utils/add-transit-days.spec.ts`: PASS (3 tests, including Friday + 2 = Sunday and Saturday + 2 = Monday).
- Current backend API smoke check: Super Admin route-list request returned 200; warehouse account was denied with 403.
- Focused Playwright E2E: 2 tests passed. On one HCM dispatch dated 2026-12-02, Đà Nẵng received ETA 2026-12-03 and Hưng Yên received ETA 2026-12-04. A later duration edit did not alter the saved ETA snapshot. The matching Hub-scoped inbound screens displayed their dates.
- `scripts/e2e-auditor.mjs`: new E2E file scored 43/50, PASS, with no auto-fail.
- `git diff --check`: PASS in root, backend, and frontend.
- Migration `1789200000000-AddHubTransitRouteEta` was applied only to the local PostgreSQL database. It is additive and reversible; historical ETA values remain NULL. No Railway Dev or Production migration was run.

## Limitations and release state

- This implementation has been pushed to the three Task 132 feature branches but has not been merged or deployed. Cloud quality gates and screenshots from Cloud Dev remain pending.
- The local E2E verifies pending ETA display and snapshot stability. It does not complete destination receiving, so the actual-receipt-date-after-completion path was not newly exercised in this task.
- The existing unrelated pending cron migration was not applied to the local database.
- Antigravity CLI delegation returned HTTP 429 quota exhaustion; implementation and verification were completed manually.

## Database and workflow notes

- New configuration rows are retained and deactivated instead of deleted. A unique directed pair prevents duplicate route definitions.
- Missing or inactive source-to-destination config produces no ETA for that stop; other configured stops on the same trip continue to receive their own ETAs.
- The root sync manifest includes `hub_transit_route_config` after `hub` and its generated sequence.
- PR #125 was created at the user's request and is open with GitHub merge state `CLEAN`/`MERGEABLE`. It has not been merged. No Telegram report, cloud deployment, or cloud database operation was performed.
