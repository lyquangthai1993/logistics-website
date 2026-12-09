# Task 132 — Hub Transit ETA Configuration

> **Date:** 2026-12-03
> **Status:** Merged into `dev`; backend and frontend Cloud Dev deployments are active and focused Cloud E2E passed.
> **Branches:** `feat/task-132-warehouse-hub-transit-eta` in root, backend, and frontend.

## Delivered

- Added `hub_transit_route_config` for Super Admin managed, directed Hub-pair durations and a nullable `trip_stop.estimatedArrivalDate` snapshot.
- Added Super Admin API and configuration screen to list, create, edit, activate, and deactivate route durations.
- Added confirmed permanent deletion for unwanted route configs. Only routes between two Hub level 1 locations appear in configuration or produce transit ETAs; the API rejects level 2 route configuration. Deleting a config does not alter historical ETA snapshots.
- On source dispatch confirmation, snapshot each downstream Hub's ETA from the source Hub's route configuration and saved business dispatch date. Each destination is calculated independently; weekends count as calendar days.
- Returned ETA separately from actual receiving date and displayed the pending ETA on the receiving Hub's inbound trip list.
- Updated role matrix, database sync ordering/sequence list, db-sync instructions, codebase audit, task TODO, and system timeline.

## Verification

- Backend `npm run build`: PASS.
- Frontend `npx tsc --noEmit`: PASS.
- `npx jest --runInBand src/trips/utils/add-transit-days.spec.ts`: PASS (3 tests, including Friday + 2 = Sunday and Saturday + 2 = Monday).
- Current backend API smoke check: Super Admin route-list request returned 200; warehouse account was denied with 403.
- Focused Playwright E2E: 2 tests passed. On one HCM dispatch dated 2026-12-02, Đà Nẵng received ETA 2026-12-03 and Hưng Yên received ETA 2026-12-04. A later duration edit did not alter the saved ETA snapshot. The matching Hub-scoped inbound screens displayed their dates.
- Follow-up focused Playwright after the delete and Hub level restriction: 2/2 tests passed locally, including level-2 route rejection, confirmed deletion from the Super Admin screen, and the existing HCM to Đà Nẵng/Hưng Yên ETA flow.
- `scripts/e2e-auditor.mjs`: new E2E file scored 43/50, PASS, with no auto-fail.
- Cloud Dev deployment gate: backend `c74e632be601101a4aa1c4c3a18991e0c7a82319` / deployment `30eb2a88-7105-4d2d-bdf2-ca4e7663acb7` and frontend `c9cc399f4e5bd9f895388fe95f9eb2acca62b17c` / deployment `550972ce-278d-45b2-a835-5766f44b666a` both reported `SUCCESS`, matched `origin/dev`, and were confirmed active. Railway reported no pending work or recent failures. Backend health returned HTTP 200; frontend root returned HTTP 307 to sign-in.
- Cloud Dev focused Playwright: `PLAYWRIGHT_BASE_URL=https://frontend-tms-core-dev.up.railway.app API_URL=https://backend-tms-core-dev.up.railway.app/api/v1 npx playwright test e2e/hub-transit-routes.spec.ts --workers=1 --retries=0` — PASS, 2/2 tests. Covered Super Admin config API/UI and HCM transit ETA display to scoped destination Hub accounts. Cloud E2E auditor: 43/50 PASS, zero auto-fails; one warning notes only one UI locator assertion in the configuration UI test.
- Cloud screenshots captured from the live application: [configuration screen](screenshot_hub_transit_config_cloud_verified.png) and [Hub ETA screen](screenshot_hub_transit_eta_cloud_verified.png).
- `git diff --check`: PASS in root, backend, and frontend.
- Migration `1789200000000-AddHubTransitRouteEta` is additive and reversible; historical ETA values remain NULL. Cloud API and dispatch E2E passed against the deployed backend. No migration or database sync was run manually through Railway; no production database operation was performed.

## Limitations and release state

- PRs [backend #97](https://github.com/lyquangthai1993/logistics-website-backend/pull/97), [frontend #159](https://github.com/lyquangthai1993/logistics-website-frontend/pull/159), and [root #125](https://github.com/lyquangthai1993/logistics-website/pull/125) were squash-merged into `dev` in dependency order. Root merge commit: `e82331f081fc53cea73de14a45aa189ebc84e2b3`.
- The local E2E verifies pending ETA display and snapshot stability. It does not complete destination receiving, so the actual-receipt-date-after-completion path was not newly exercised in this task.
- The pending transfer visibility regression invariant from Task 128 and post-receipt actual-date rendering were not specifically exercised by this focused Cloud Dev suite.
- The existing unrelated pending cron migration was not applied to the local database.
- Antigravity CLI delegation returned HTTP 429 quota exhaustion; implementation and verification were completed manually.

## Database and workflow notes

- Route configurations can be deactivated for temporary changes or permanently deleted when no longer needed. Deleting a route does not affect the ETA snapshot already stored on dispatched trip stops. A unique directed pair prevents duplicate route definitions.
- Missing or inactive source-to-destination config produces no ETA for that stop; other configured stops on the same trip continue to receive their own ETAs.
- The root sync manifest includes `hub_transit_route_config` after `hub` and its generated sequence.
- No Telegram report or Production deployment/database operation was performed. The initial `npm run railway:wait` used a stale linked project context and reported `MISSING_SERVICE`; verification was then completed read-only against the canonical Railway project/environment and exact service IDs using Railway MCP, Git SHAs, and bounded HTTP health probes. This was a verification context mismatch, not a missing deployment.
