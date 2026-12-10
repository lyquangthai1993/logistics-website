# Backend API Audit — Logistics TMS

**Date:** 2026-12-10  
**Scope:** Static audit of all NestJS HTTP controller surfaces in the backend submodule, plus targeted runtime checks of the SUPER_ADMIN intervention API on a disposable local PostgreSQL clone.  
**Baseline:** backend `origin/dev` and feature worktree base both resolve to `3be000b91a710ef958fa146de4a85aab66771e2b`; MVP changes in the worktree are uncommitted. The audit does not represent a fresh remote fetch or a Railway deployment verification.

## Executive summary

The backend has 21 controller files covering authentication and social sign-in, orders/warehouse, trips/fleet, users/hubs/reference data, reports/cron jobs, notifications/mail, files, and health. The feature branch adds a dedicated SUPER_ADMIN intervention controller with 13 routes. The backend uses NestJS URI versioning under `/api/v1`, global DTO validation, JWT guards, role metadata, TypeORM, and a global response/error layer.

The feature's role gate and append-only intervention audit are present. Targeted runtime tests confirm anonymous requests are rejected, a warehouse role is forbidden, invalid reasons and invalid stock edits return validation errors, and a stale preview is applied against the latest locked row values. The order-field PATCH previously committed its transaction and then awaited expensive all-Hub summary work; it now schedules the derived summary refresh after the response and limits that work to Hubs referenced by the order, its inventory transactions, or trips.

This is a source-level route and cross-cutting audit, not an exhaustive live contract test or load test of every endpoint. Claims about N+1 behaviour, latency, payload ceilings, provider configuration, and module-specific business guards require dedicated measurements or environment checks and are marked accordingly.

## Route inventory

All controller files under `backend/src` containing `@Controller` were reviewed for route decorators, guard and role metadata, DTO use, and response patterns. The controller-level inventory is:

| Controller/module | API surface reviewed | Main audit focus |
|---|---|---|
| `auth` | login/register, email confirmation, refresh/logout, account read/update/delete, login-as | authentication, throttling, token handling, privileged impersonation |
| `auth-google`, `auth-facebook`, `auth-apple` | provider login | provider identity validation and account linking |
| `orders` | create/list/stats/code lookup/detail/ledger/admin override/update/submit/no-vehicle/delete/activity/reconcile | order lifecycle, role guards, transaction and audit consistency |
| `warehouse` | order summaries/list/KPI, trips/manifests/history, inbound/outbound, rollback, inventory transactions | hub scoping, inventory ledger, high-volume queries, soft delete/restore |
| `super-admin-intervention` | search/detail/audit/preview; order/trip field and status operations; inventory edit/delete/restore | privileged boundary, stale preview, ACID audit |
| `trips` | create/split/list/stats/detail/update/confirm/delete | trip lifecycle and linked order/inventory writes |
| `admin-reports` | operational reports/sync, daily trips, cronjob read/config/rerun, regional dispatch/sync | read/write split, expensive report and job actions |
| `users` | create/list/detail/update/delete | SUPER_ADMIN-only account administration |
| `hubs` | create/list/active/detail/update/toggle/delete | role metadata and destructive changes |
| `vehicles`, `drivers` | CRUD | SUPER_ADMIN/FLEET_MANAGER boundary |
| `hub-transit-routes` | CRUD | SUPER_ADMIN-only configuration |
| `province-reference` | list | read access for configured operational roles |
| `notifications` | create/test/list/stats/unread/read/read-all | role set, user scoping and test-send exposure |
| `mail` | queue status/cleanup/test-send | authenticated access and operational impact |
| `files` (local, S3, S3-presigned providers) | upload/download | provider-dependent auth and file path validation |
| `home` | root/health | public health surface and response conventions |

The feature controller currently exposes 13 actions under `/api/v1/admin/interventions`: `GET search`; `GET :type/:id`; `GET :type/:id/audit`; `POST :type/:id/preview`; order `PATCH fields`, `POST status-transition`, `POST status-force-set`; trip equivalents; inventory transaction `PATCH`, `DELETE`, and `POST restore`.

## Cross-cutting findings

### A-01 — Authenticated route groups can inherit permissive role behaviour (Medium)

`RolesGuard` returns `true` when no role metadata exists, except for `REPORT_VIEWER`. This means a controller protected by JWT and `RolesGuard` but lacking `@Roles` on both the class and handler is authenticated-only, not explicitly role-limited. See [`roles.guard.ts`](../../../backend/src/roles/roles.guard.ts) and the route groups listed above. Some services also perform their own role or hub checks, so this is a metadata governance risk rather than a claim that every such route is exploitable.

**Recommendation:** require explicit role metadata for protected controllers, or maintain a reviewed allowlist for intentionally authenticated-only endpoints. Add a guard test that enumerates routes with JWT guards and missing role metadata.

### A-02 — Unknown DTO properties are stripped silently (Low/Medium)

The global `ValidationPipe` transforms input and enables `whitelist`; it does not enable `forbidNonWhitelisted`. Unexpected payload fields are removed instead of rejected. This can hide client/server contract drift, though it does not by itself allow those fields to be persisted. See [`validation-options.ts`](../../../backend/src/utils/validation-options.ts) and [`main.ts`](../../../backend/src/main.ts).

**Recommendation:** enable `forbidNonWhitelisted` only after existing API clients and nested DTOs are checked for compatibility; otherwise add endpoint contract tests before changing global behaviour.

### A-03 — Throttling and list bounds are not uniform (Medium; exposure needs runtime review)

Throttle metadata is concentrated on selected controllers/routes; other high-cost reads and writes do not declare local limits. Warehouse summary refresh builds grouped result sets with a `limit` up to 100,000 for each status bucket. See [`warehouse.service.ts`](../../../backend/src/orders/warehouse.service.ts) and the report controller/service. This is a resource-risk signal from source inspection; no production-scale latency or memory benchmark was run.

**Recommendation:** define route-class budgets, cap user-controlled pagination/export size, and measure representative query count, response size, and p95 latency on a safe seeded dataset.

### A-04 — General activity logging is not uniformly fail-closed (Medium)

Legacy flows include `safeLogActivity` paths that catch log failures. This is suitable only where audit is explicitly best-effort; it cannot satisfy mandatory administrative audit. The intervention path directly writes its dedicated audit and summary activity in the same TypeORM transaction, so an audit write failure rejects the transaction. See [`order-activity-log.service.ts`](../../../backend/src/orders/order-activity-log.service.ts) and [`super-admin-intervention.service.ts`](../../../backend/src/orders/super-admin-intervention.service.ts).

**Recommendation:** preserve the separation: intervention audit must stay fail-closed and transactional; keep best-effort activity logging explicit in ordinary workflows.

### A-05 — Activity log model contains a bearer-token field (High sensitivity; handling requires verification)

The order activity model has a `bearerToken` property and the legacy admin override can pass a token into logging. The new intervention path sets this field to `null`. The audit found the storage path, but did not prove whether older rows contain credentials or how long they are retained. See [`orders.service.ts`](../../../backend/src/orders/orders.service.ts) and the activity entity.

**Recommendation:** stop persisting bearer credentials in activity records, verify historical values without printing them, and define a safe remediation/retention policy before any cleanup.

### A-06 — Upload and report operations need provider/environment contract coverage (Medium; not runtime verified)

There are multiple file-provider controller implementations and report endpoints that can trigger synchronization or scheduled work. Static review cannot establish which provider is active in each environment, storage ACLs, maximum upload size, or the cost and idempotency of each report refresh.

**Recommendation:** run provider-specific auth/path/size tests and bounded report contract tests against isolated infrastructure; do not use production writes for these checks.

## SUPER_ADMIN intervention API findings

### A-07 — Order update DTO previously lost runtime validation metadata (High; fixed in this worktree)

The controller accepted `AdminOverrideOrderDto & { reason?: string }`. An intersection type can reflect as `Object` to Nest's `ValidationPipe`, bypassing property validation. The PATCH handler now uses a concrete `AdminInterventionOrderUpdateDto` with explicit decorators. Runtime validation tests cover short reasons, and valid patches return `200` on the disposable clone. See [`super-admin-intervention.controller.ts`](../../../backend/src/orders/super-admin-intervention.controller.ts) and [`super-admin-intervention.dto.ts`](../../../backend/src/orders/dto/super-admin-intervention.dto.ts).

### A-08 — Order field PATCH awaited all-Hub snapshots after commit (High; fixed in this worktree)

`adminOverride` committed the order, transaction and audit, then awaited `refreshAllHubOrderSummaries`. Each active Hub performs four grouped aggregations with up to 100,000 rows per query. The client could therefore remain in “applying” after the mutation had committed. The intervention path now returns after commit and schedules only related-Hub derived summary refreshes in the background; failures are logged. The legacy override path retains its awaited refresh behaviour. E2E asserts the intervention PATCH responds within 8 seconds on the local clone.

**Operational note:** these summary rows are derived data and can lag while the refresh runs. The underlying order, inventory adjustment and audit remain committed atomically. This asynchronous refresh is not a substitute for adding a durable job if process-restart guarantees become a requirement.

### A-09 — Preview shows counts/merge values rather than a full ledger projection (High; open)

The preview service merges requested fields into a before/after object and returns related trip/transaction counts. It does not project every affected Hub, sibling waybill, or recalculated inventory row. The apply handlers re-read and lock current rows, so the applied values use current state, but preview transparency is incomplete for broad effects.

**Recommendation:** extend preview with an explicit impact projection for affected orders, trips, Hub balances, and transaction changes, including bounded pagination or a count plus sample. Keep preview read-only; apply must still recompute under lock.

### A-10 — Inventory recomputation does not recalculate sibling transaction balances (High; open)

Editing/deleting/restoring a source inventory transaction recomputes grouped order totals, but sibling transaction `remainingQuantity` values are not rebuilt. Warehouse ledger paths consume per-transaction remaining quantity. This may leave historical rows inconsistent with the new active transaction set. See [`super-admin-intervention.service.ts`](../../../backend/src/orders/super-admin-intervention.service.ts) and warehouse ledger consumers.

**Recommendation:** define the canonical remaining-quantity rule by transaction chronology and recompute affected siblings in the same transaction; add inbound/outbound/adjustment ordering tests.

### A-11 — Activity summary is too detailed for some trip/inventory actions (Medium; open)

Trip and inventory intervention paths pass full before/after objects to the existing activity log, while the brief requires that feed to show a summary and the dedicated append-only audit to hold the detailed snapshots. Order field intervention already writes summary values only.

**Recommendation:** store action label, actor, time, reason, and changed-field summary in activity log; preserve full before/after only in the intervention audit table.

### A-12 — Negative transaction weight/volume validation is incomplete (Medium; open)

The service rejects negative quantity for non-ADJUSTMENT records but DTOs permit negative `totalWeight` and `totalVolume`. Signed quantity may be meaningful for ADJUSTMENT; negative weight/volume rules are not equivalently constrained.

**Recommendation:** define field-level rules per transaction type and reject unsupported negative values in DTO/service validation before writes.

### A-13 — Soft-deleted records may appear actionable but be rejected on write (Low/Medium; open)

Search/detail use `withDeleted`, while several mutation locks require `deletedAt IS NULL`. This supports visibility for restore but can make a deleted trip/order appear to have edit actions that will fail. The UI should make the deleted state and supported restore path explicit.

**Recommendation:** return allowed actions with detail state or disable unsupported mutations in the UI; retain restore as the explicit route for deleted transactions.

## Targeted runtime verification

Executed against `logistics_tms_superadmin_regression_20261210`, a disposable clone of local `devcopy`. The source `devcopy` and remote environments were not written.

| Scenario | Observed result |
|---|---|
| Anonymous intervention search | `401` |
| Authenticated WAREHOUSE_MANAGER intervention search | `403` |
| Short reason on preview | `422`, localized minimum-length message |
| Negative quantity on INBOUND transaction | `422`, operation rejected |
| Preview quantity 6, concurrent intervention sets 5, stale preview value applies 6 | `200`; latest audit before value is 5 and after value is 6 |
| Order metric intervention PATCH response | `200` within the test's 8-second bound after the summary refresh change |
| Test spec source cross-audit | 50/50 on initial spec before the latest additions; rerun after changes is recorded in `TEST_EVIDENCE.md` |

Additional UI states (empty/loading/declined/business validation) and detailed pass/fail outcomes are recorded in [`TEST_EVIDENCE.md`](./TEST_EVIDENCE.md).

## Limits and follow-up order

1. Complete fixes for A-09 through A-13 before operational acceptance.
2. Add rollback fault-injection tests proving audit failure rolls back order/trip/inventory writes.
3. Expand integration coverage across every API controller, upload provider, report sync, and pagination/export bound. This report inventories all controller modules but does not claim all route contracts were exercised at runtime.
4. Compare against a freshly fetched `origin/dev` before any PR or release review; current local refs share the recorded base SHA, but no fetch or cloud deployment check was part of this task.

## Appendix — exact controller route inventory

These are the HTTP routes found by scanning method decorators in all 21 controller files. They are statically inventoried; route-by-route runtime execution is outside this audit's verification boundary.

| Controller | Routes |
|---|---|
| `auth` | `POST /api/v1/auth/email/login`, `POST /api/v1/auth/login-as/:userId`, `POST /api/v1/auth/login-as`, `POST /api/v1/auth/email/register`, `POST /api/v1/auth/email/confirm`, `POST /api/v1/auth/email/confirm/new`, `POST /api/v1/auth/forgot/password`, `POST /api/v1/auth/reset/password`, `GET /api/v1/auth/me`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `PATCH /api/v1/auth/me`, `DELETE /api/v1/auth/me` |
| OAuth login | `POST /api/v1/auth/apple/login`, `POST /api/v1/auth/facebook/login`, `POST /api/v1/auth/google/login` |
| `orders` | `POST /api/v1/orders`, `GET /api/v1/orders`, `GET /api/v1/orders/stats`, `GET /api/v1/orders/generate-code`, `POST /api/v1/orders/refresh-metrics`, `GET /api/v1/orders/check-code`, `GET /api/v1/orders/:id`, `GET /api/v1/orders/:id/ledger`, `PATCH /api/v1/orders/:id/admin-override`, `PATCH /api/v1/orders/:id`, `PATCH /api/v1/orders/:id/submit`, `PATCH /api/v1/orders/:id/no-vehicle`, `DELETE /api/v1/orders/:id`, `GET /api/v1/orders/code/:orderCode/activity-logs`, `POST /api/v1/orders/code/:orderCode/reconcile` |
| `warehouse` | `GET /api/v1/warehouse/orders/summary`, `GET /api/v1/warehouse/orders`, `GET /api/v1/warehouse/kpi`, `GET /api/v1/warehouse/outbound-trips`, `GET /api/v1/warehouse/inbound-trips`, `GET /api/v1/warehouse/trips/:tripCode/manifest`, `GET /api/v1/warehouse/trips/:tripCode/history`, `POST /api/v1/warehouse/trips/:tripCode/append-order`, `GET /api/v1/warehouse/trips/:tripCode/available-outbound-orders`, `POST /api/v1/warehouse/trips/:tripCode/append-stored-orders`, `PATCH /api/v1/warehouse/trips/:tripCode/orders/:orderId/destination`, `POST /api/v1/warehouse/trips/:tripCode/transit-step`, `POST /api/v1/warehouse/inbound/quick-create`, `POST /api/v1/warehouse/inbound/batch-create`, `GET /api/v1/warehouse/inbound/receipt-data`, `POST /api/v1/warehouse/inbound/confirm`, `POST /api/v1/warehouse/outbound/confirm`, `POST /api/v1/warehouse/outbound/draft`, `DELETE /api/v1/warehouse/outbound/drafts/:tripCode`, `DELETE /api/v1/warehouse/inbound/drafts/:tripCode`, `POST /api/v1/warehouse/trips/:tripCode/rollback`, `GET /api/v1/warehouse/orders/:orderCode/transactions`, `PATCH /api/v1/warehouse/transactions/:id/quantity`, `PATCH /api/v1/warehouse/transactions/:id`, `DELETE /api/v1/warehouse/transactions/:id`, `POST /api/v1/warehouse/transactions/:id/restore` |
| `super-admin-intervention` | `GET /api/v1/admin/interventions/search`, `GET /api/v1/admin/interventions/:type/:id/audit`, `GET /api/v1/admin/interventions/:type/:id`, `POST /api/v1/admin/interventions/:type/:id/preview`; order `PATCH /api/v1/admin/interventions/orders/:id/fields`, `POST /api/v1/admin/interventions/orders/:id/status-transition`, `POST /api/v1/admin/interventions/orders/:id/status-force-set`; trip `PATCH /api/v1/admin/interventions/trips/:id/fields`, `POST /api/v1/admin/interventions/trips/:id/status-transition`, `POST /api/v1/admin/interventions/trips/:id/status-force-set`; inventory `PATCH /api/v1/admin/interventions/inventory-transactions/:id`, `DELETE /api/v1/admin/interventions/inventory-transactions/:id`, `POST /api/v1/admin/interventions/inventory-transactions/:id/restore` |
| `trips` | `POST /api/v1/trips`, `POST /api/v1/trips/split`, `GET /api/v1/trips`, `GET /api/v1/trips/stats`, `GET /api/v1/trips/:id`, `PATCH /api/v1/trips/:id`, `PATCH /api/v1/trips/:id/confirm`, `DELETE /api/v1/trips/:id` |
| `admin-reports` | `GET /api/v1/admin/reports/operational`, `POST /api/v1/admin/reports/operational/sync`, `GET /api/v1/admin/reports/operational/daily-trips`, `GET /api/v1/admin/reports/cronjobs`, `PATCH /api/v1/admin/reports/cronjobs/config`, `POST /api/v1/admin/reports/cronjobs/rerun`, `GET /api/v1/admin/reports/regional-dispatch`, `POST /api/v1/admin/reports/regional-dispatch/sync` |
| `users` | `POST /api/v1/users`, `GET /api/v1/users`, `GET /api/v1/users/:id`, `PATCH /api/v1/users/:id`, `DELETE /api/v1/users/:id` |
| `hubs` | `POST /api/v1/hubs`, `GET /api/v1/hubs`, `GET /api/v1/hubs/active`, `GET /api/v1/hubs/:id`, `PATCH /api/v1/hubs/:id`, `PATCH /api/v1/hubs/:id/toggle-active`, `DELETE /api/v1/hubs/:id` |
| `vehicles`, `drivers` | Vehicles: `POST /api/v1/vehicles`, `GET /api/v1/vehicles`, `GET /api/v1/vehicles/:id`, `PATCH /api/v1/vehicles/:id`, `DELETE /api/v1/vehicles/:id`. Drivers use the same methods on `/api/v1/drivers` and `/api/v1/drivers/:id`. |
| `hub-transit-routes` | `GET /api/v1/hub-transit-routes`, `POST /api/v1/hub-transit-routes`, `PATCH /api/v1/hub-transit-routes/:id`, `DELETE /api/v1/hub-transit-routes/:id` |
| `province-reference` | `GET /api/v1/province-references` |
| `notifications` | `POST /api/v1/notifications`, `POST /api/v1/notifications/send-test`, `GET /api/v1/notifications`, `GET /api/v1/notifications/stats`, `GET /api/v1/notifications/unread-count`, `PATCH /api/v1/notifications/:id/read`, `PATCH /api/v1/notifications/read-all` |
| `mail` | `GET /api/v1/mail/queue-status`, `POST /api/v1/mail/queue-clean`, `POST /api/v1/mail/test-send` |
| file providers | Local: `POST /api/v1/files/upload`, `GET /api/v1/files/:path`; S3 and S3-presigned: `POST /api/v1/files/upload` |
| `home` | `GET /api/v1`, `GET /api/v1/health` |
