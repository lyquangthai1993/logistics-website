# Task 132 — Hub Transit ETA Configuration

**Status:** implementation committed and pushed; PR creation in progress; no merge or cloud deployment
**Request source:** User-provided Vietnamese warehouse feedback screenshots and follow-up decisions
**Branches:** `feat/task-132-warehouse-hub-transit-eta` in root, backend, and frontend
**Schema approval:** User approved adding a route configuration table and a nullable per-stop ETA field on 2026-12-03.

## Problem

Warehouse receiving screens currently derive a trip date from the pickup date or the receiving confirmation timestamp. For an inter-hub transfer, the receiving hub needs to see its own expected arrival date calculated from the source hub's saved dispatch date and the configured transit duration for each route leg. The actual receipt date must remain distinct from the ETA.

## Decisions

- Use the saved business dispatch date from the source hub as day D. Preserve the existing Vietnam-date handling and planned-date behavior from the December 2, 2026 frontend/backend merges.
- Count calendar days continuously; weekends and holidays are ordinary days.
- Super Admin manages directed hub-to-hub transit-day configurations through the application UI.
- Persist an ETA snapshot per `trip_stop` when the source hub confirms dispatch. Later configuration edits do not rewrite ETAs for already-dispatched trips.
- Calculate each receiving Hub's ETA directly from the source Hub using that directed Hub-pair duration. `stopSequence` is not treated as physical travel time because current stop ordering is derived from the destination list.
- If a source-to-destination Hub pair has no active configuration, return no ETA for that Hub; continue calculating ETA for other configured Hubs on the same trip.
- Keep planned ETA and actual receiving confirmation date as separate API values. Existing actual receipt-date behavior remains authoritative after a hub completes receipt.
- Keep pending transfer trips hidden from destination hubs until the source hub confirms dispatch, preserving Task 128 behavior.

## Scope

- Backend: route-configuration entity/module/API, Super Admin authorization and validation, migration, per-stop ETA snapshot calculation, warehouse inbound response fields.
- Frontend: Super Admin route configuration page and navigation entry, create/edit/deactivate flow, display ETA on receiving trip rows/details while preserving actual receipt date.
- Root: RBAC matrix, database sync table/sequence ordering, this task record.
- No cloud deployment, Telegram report, or cloud database operation is authorized. The user explicitly requested a PR to `dev` on 2026-12-03; feature-branch commits and pushes are complete, PR creation is in progress, and merge/deployment remain outside the request.

## Proposed data model

- New table `hub_transit_route_config`: `id`, `originHubId`, `destinationHubId`, `transitDays`, `isActive`, and standard audit timestamps. Enforce a unique directed `(originHubId, destinationHubId)` pair, foreign keys to `hub`, and `transitDays >= 1`.
- Add nullable `estimatedArrivalDate` (date-only) to `trip_stop`. Existing stops remain NULL; do not backfill historical ETAs without reliable route-duration and dispatch-date data.
- Deactivate route configurations instead of deleting referenced configuration rows.

## Acceptance criteria

- [x] Super Admin can list, create, edit, and deactivate directed route-duration configurations. Duplicate directed pairs, same-hub routes, invalid hub IDs, and transit durations below one day are rejected with localized messages.
- [x] Only Super Admin can access the configuration UI routes and write APIs; route/API guards and sidebar visibility agree with the RBAC matrix.
- [x] With HCM→Đà Nẵng configured as 1 day and HCM→Hưng Yên as 2 days, dispatch confirmed on 2026-12-02 yields ETAs 2026-12-03 and 2026-12-04 respectively.
- [x] Friday + 2 days yields Sunday; Saturday + 2 days yields Monday.
- [x] For one trip serving both Đà Nẵng and Hưng Yên from HCM, each ETA is calculated independently from HCM.
- [x] ETA is snapshotted at source dispatch confirmation and is unchanged when route configuration is later edited.
- [ ] Actual receiving confirmation date remains separate and is still shown after the destination hub completes receipt.
- [ ] Pending transfer visibility behavior from Task 128 is unchanged; non-transfer and legacy trips without route configuration do not receive fabricated dates.
- [x] Migration is additive and reversible; existing `trip_stop` data is retained and ETA remains NULL for historical rows.
- [x] Update `scripts/railway-db-sync.mjs` in strict foreign-key order and update `.agents/skills/db-sync-prod-to-dev/SKILL.md` for the new table and sequence.
- [ ] Record exact verification results and limitations here. Do not mark verified without evidence.

## Verification plan

- Backend focused coverage: route-config validation/authorization, date-only calendar arithmetic, direct origin-to-destination durations, missing configuration, persistence snapshot, and unchanged actual-receipt semantics.
- Frontend focused E2E: Super Admin configuration API plus edit/deactivate UI, and one real trip with both HCM→Đà Nẵng and HCM→Hưng Yên configured and displayed to the correctly scoped Hub accounts.
- Required repository workflow: local servers and local E2E first, then review/audit; no push or Cloud Dev run without a separate explicit request.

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
