# Task 132 — Hub Transit ETA Configuration

**Status:** Original PRs #97, #159, and #125 merged and Cloud Dev verified; follow-up delete and Hub level 1 restriction are implemented and locally verified, awaiting separate review/merge/deploy
**Request source:** User-provided Vietnamese warehouse feedback screenshots and follow-up decisions
**Branches:** `feat/task-132-warehouse-hub-transit-eta` in root, backend, and frontend
**Schema approval:** User approved adding a route configuration table and a nullable per-stop ETA field on 2026-12-03.

## Problem

Warehouse receiving screens currently derive a trip date from the pickup date or the receiving confirmation timestamp. For an inter-hub transfer, the receiving hub needs to see its own expected arrival date calculated from the source hub's saved dispatch date and the configured transit duration for each route leg. The actual receipt date must remain distinct from the ETA.

## Decisions

- Use the saved business dispatch date from the source hub as day D. Preserve the existing Vietnam-date handling and planned-date behavior from the December 2, 2026 frontend/backend merges.
- Count calendar days continuously; weekends and holidays are ordinary days.
- Super Admin manages directed hub-to-hub transit-day configurations through the application UI.
- Transit ETA configuration and calculation apply only when both the origin and destination are Hub level 1; Hub level 2 routes are excluded and rejected by the API.
- Persist an ETA snapshot per `trip_stop` when the source hub confirms dispatch. Later configuration edits do not rewrite ETAs for already-dispatched trips.
- Calculate each receiving Hub's ETA directly from the source Hub using that directed Hub-pair duration. `stopSequence` is not treated as physical travel time because current stop ordering is derived from the destination list.
- If a source-to-destination Hub pair has no active configuration, return no ETA for that Hub; continue calculating ETA for other configured Hubs on the same trip.
- Keep planned ETA and actual receiving confirmation date as separate API values. Existing actual receipt-date behavior remains authoritative after a hub completes receipt.
- Keep pending transfer trips hidden from destination hubs until the source hub confirms dispatch, preserving Task 128 behavior.

## Scope

- Backend: route-configuration entity/module/API, Super Admin authorization and validation, migration, per-stop ETA snapshot calculation, warehouse inbound response fields.
- Frontend: Super Admin route configuration page and navigation entry, create/edit/activate/deactivate/delete flow, display ETA on receiving trip rows/details while preserving actual receipt date.
- Root: RBAC matrix, database sync table/sequence ordering, this task record.
- The user explicitly requested merge and Cloud Dev retest on 2026-12-03. PRs #97 (backend), #159 (frontend), and #125 (root) were squash-merged in dependency order. No production deployment or database operation was requested or performed.

## Proposed data model

- New table `hub_transit_route_config`: `id`, `originHubId`, `destinationHubId`, `transitDays`, `isActive`, and standard audit timestamps. Enforce a unique directed `(originHubId, destinationHubId)` pair, foreign keys to `hub`, and `transitDays >= 1`.
- Add nullable `estimatedArrivalDate` (date-only) to `trip_stop`. Existing stops remain NULL; do not backfill historical ETAs without reliable route-duration and dispatch-date data.
- Super Admin can deactivate a route for temporary changes or permanently delete an unwanted route. Existing per-stop ETA snapshots are independent and remain unchanged after route deletion.

## Acceptance criteria

- [x] Super Admin can list, create, edit, and deactivate directed route-duration configurations. Duplicate directed pairs, same-hub routes, invalid hub IDs, and transit durations below one day are rejected with localized messages.
- [x] Only Super Admin can access the configuration UI routes and write APIs; route/API guards and sidebar visibility agree with the RBAC matrix.
- [x] Route configuration is limited to Hub level 1 for both endpoints; Hub level 2 route creation is rejected and level 2 routes do not generate ETAs.
- [x] Super Admin can permanently delete an unwanted route after confirmation; already-snapshotted trip ETAs remain unchanged.
- [x] With HCM→Đà Nẵng configured as 1 day and HCM→Hưng Yên as 2 days, dispatch confirmed on 2026-12-02 yields ETAs 2026-12-03 and 2026-12-04 respectively.
- [x] Friday + 2 days yields Sunday; Saturday + 2 days yields Monday.
- [x] For one trip serving both Đà Nẵng and Hưng Yên from HCM, each ETA is calculated independently from HCM.
- [x] ETA is snapshotted at source dispatch confirmation and is unchanged when route configuration is later edited.
- [ ] Actual receiving confirmation date remains separate and is still shown after the destination hub completes receipt.
- [ ] Pending transfer visibility behavior from Task 128 is unchanged; non-transfer and legacy trips without route configuration do not receive fabricated dates.
- [x] Migration is additive and reversible; existing `trip_stop` data is retained and ETA remains NULL for historical rows.
- [x] Update `scripts/railway-db-sync.mjs` in strict foreign-key order and update `.agents/skills/db-sync-prod-to-dev/SKILL.md` for the new table and sequence.
- [x] Record exact local and Cloud Dev verification results and remaining limitations in this task record and `RESOLUTION.md`.

## Verification plan

- Backend focused coverage: route-config validation/authorization, date-only calendar arithmetic, direct origin-to-destination durations, missing configuration, persistence snapshot, and unchanged actual-receipt semantics.
- Frontend focused E2E: Super Admin configuration API plus edit/deactivate UI, and one real trip with both HCM→Đà Nẵng and HCM→Hưng Yên configured and displayed to the correctly scoped Hub accounts.
- Required repository workflow: local servers and local E2E first, then review/audit; Cloud Dev verification requires explicit user request and confirmed Railway build/cutover.

## Antigravity task run manifest

| Task | Executor | Model | Mode | Write scope | Depends on | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 132 | Antigravity attempted, completed manually by Codex | `gemini-4-hydrogen-xhigh` (schema, date semantics, and RBAC span three repos) | sequential | Backend trip/warehouse modules, frontend admin/warehouse UI and nav/guards, root RBAC/data-sync docs and this folder | User schema approval; decisions above | local implementation verified; `agy` model requests returned HTTP 429 quota exhaustion |

## Initial environment notes

- Initial local backend startup reported `ECONNREFUSED 127.0.0.1:15432`; started the repository's local PostgreSQL Compose service, then applied only this task's additive migration locally. The unrelated pending cron migration was not run.
- `npm run dev:ensure` reported frontend `http://localhost:4000` and backend `http://localhost:4001` healthy, but the backend process on 4001 predates the final build. Built current backend code and started a separate current-code process on port 4002 for bounded API authorization smoke checks; no process was terminated.
- `npm run build` (backend): PASS.
- `npx tsc --noEmit` (frontend): PASS.
- `npx jest --runInBand src/trips/utils/add-transit-days.spec.ts`: PASS, 1 suite / 3 tests (weekends, year boundary, invalid inputs).
- Current-code API smoke check on port 4002: Super Admin GET route config returned 200; warehouse account returned 403.
- `npx playwright test e2e/hub-transit-routes.spec.ts --workers=1 --retries=0`: PASS, 2 tests. Coverage includes real Super Admin configuration CRUD and a real HCM dispatch dated 2026-12-02; the same trip returns 2026-12-03 for Đà Nẵng and 2026-12-04 for Hưng Yên. Editing the Hưng Yên duration after dispatch leaves the existing ETA unchanged. Receiving UI dates are asserted for the matching Hub account. Test data is rolled back and route configuration is restored/deactivated.
- `node scripts/e2e-auditor.mjs`: the new spec scored 43/50 (PASS; 0 auto-fail). Existing unrelated specs also produce audit findings.
- This task's additive migration was applied only to local PostgreSQL. No Cloud Dev or production migration was run.
- No task screenshots were copied into this folder; the supplied attachments remain only in their original location.
- GitHub PRs merged: backend [#97](https://github.com/lyquangthai1993/logistics-website-backend/pull/97) at `c74e632be601101a4aa1c4c3a18991e0c7a82319`; frontend [#159](https://github.com/lyquangthai1993/logistics-website-frontend/pull/159) at `c9cc399f4e5bd9f895388fe95f9eb2acca62b17c`; root [#125](https://github.com/lyquangthai1993/logistics-website/pull/125) at `e82331f081fc53cea73de14a45aa189ebc84e2b3`.
- Railway Dev verification: backend deployment `30eb2a88-7105-4d2d-bdf2-ca4e7663acb7`, commit `c74e632be601101a4aa1c4c3a18991e0c7a82319`, `SUCCESS` and active; frontend deployment `550972ce-278d-45b2-a835-5766f44b666a`, commit `c9cc399f4e5bd9f895388fe95f9eb2acca62b17c`, `SUCCESS` and active. Railway environment status reported both online, one running replica each, no recent failures, and no pending rollout. Backend health was HTTP 200; frontend root was HTTP 307 to sign-in.
- Cloud Dev Playwright: `PLAYWRIGHT_BASE_URL=https://frontend-tms-core-dev.up.railway.app API_URL=https://backend-tms-core-dev.up.railway.app/api/v1 npx playwright test e2e/hub-transit-routes.spec.ts --workers=1 --retries=0` — PASS, 2/2. This verified Super Admin config UI/API and HCM dispatch ETAs displayed to the matching Hưng Yên/Đà Nẵng accounts. `node scripts/e2e-auditor.mjs frontend/e2e/hub-transit-routes.spec.ts` — 43/50 PASS, 0 auto-fails; one warning remains that the configuration UI test has only one UI locator assertion.
- Cloud screenshots from this task's E2E run are recorded as `screenshot_hub_transit_config_cloud_verified.png` and `screenshot_hub_transit_eta_cloud_verified.png` in this feedback folder.
- Cloud Dev test data cleanup completed in the E2E teardown. No production deployment, migration, or Cloud Dev database sync operation was run manually. The live route API and dispatch E2E passed against the deployed backend.
