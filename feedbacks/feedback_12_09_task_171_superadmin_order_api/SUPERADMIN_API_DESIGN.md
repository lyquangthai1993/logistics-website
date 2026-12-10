# SUPER_ADMIN Intervention API — Target Design

**Version:** 1.0  
**Route namespace:** `/api/v1/admin/interventions`  
**Audience:** SUPER_ADMIN only  
**Status:** Implemented locally in the MVP; findings below separate current behaviour from target requirements still open.

## Goals and invariants

- Operate on exactly one order, trip line, or inventory transaction per request. No bulk endpoint.
- Allow inspection and supported intervention at every lifecycle state, including completed records.
- Keep ordinary lifecycle transitions separate from force-setting a status.
- Require a reason for every write. Preserve actor, timestamp, subject, and before/after snapshots.
- Re-read and lock current data at apply time. A prior preview is informational; it is not a stale write token.
- Commit business data and the detailed intervention audit in the same TypeORM transaction. An audit failure rolls back the entire write.
- Keep the existing activity feed concise. Store full before/after snapshots in a dedicated append-only audit table.
- Soft-delete inventory transactions and allow an explicit restore route.

## Authentication and common contract

Every route requires a valid JWT and `SUPER_ADMIN` role metadata at controller level. The route-level guard is `AuthGuard('jwt')` plus `RolesGuard`. The frontend route/menu also restricts the page to SUPER_ADMIN; the API remains the authoritative check.

Successful responses use the existing API envelope (`statusCode`, `message`, `data`, `timestamp`). Errors use the existing localized error envelope. Validation should return `422`; unauthenticated and unauthorized access should return `401` and `403`; missing records should return `404`; invalid lifecycle transitions or impossible inventory projections should return `400`/`422`.

Every mutation DTO includes `reason` (minimum 5 characters). Order field update also accepts legacy `auditReason` for service compatibility; new clients should send `reason`.

## Endpoint map

| Method and path | Purpose | Request / response |
|---|---|---|
| `GET /search?type=ORDER\|TRIP\|INVENTORY_TRANSACTION&q=...` | Find records across lifecycle states, including deleted rows when needed for restore | `q` minimum 2 characters; bounded to 30 results. Response identifies type, id, business code, status, deletion state and updated time. |
| `GET /:type/:id` | Inspect current record and related operation rows | Order includes linked trips and inventory transactions; trip/transaction includes its related order and Hub details. |
| `GET /:type/:id/audit` | Read detailed intervention history | Newest first, bounded to 100 snapshots; append-only table is the source of detail. |
| `POST /:type/:id/preview` | Preview one action against current data | `{ action, changes?, reason }`; returns before/after and impact projection. No data write. |
| `PATCH /orders/:id/fields` | Update order contract and supported fields | `AdminInterventionOrderUpdateDto`; includes `reason`, changed order fields and selected Hub where required. Returns the updated order. |
| `POST /orders/:id/status-transition` | Apply a valid business transition | `{ status, reason }`; rejects an edge not in the order lifecycle map. |
| `POST /orders/:id/status-force-set` | Set a permitted order status directly | `{ status, reason }`; separately audited and previewed. |
| `PATCH /trips/:id/fields` | Update supported trip-line fields | Driver, vehicle, dates, and notes plus `reason`. |
| `POST /trips/:id/status-transition` | Apply a valid trip transition | `{ status, reason }`; rejects an edge not in the trip lifecycle map. |
| `POST /trips/:id/status-force-set` | Set a permitted trip status directly | `{ status, reason }`; separately audited and previewed. |
| `PATCH /inventory-transactions/:id` | Edit the original inventory transaction | Quantity, weight, volume, notes, destination and vehicle/driver fields plus `reason`; recomputes linked order metrics. |
| `DELETE /inventory-transactions/:id` | Soft-delete a transaction | `{ reason }`; keeps row and detailed audit; rejects a projection that would make available stock negative. |
| `POST /inventory-transactions/:id/restore` | Restore a soft-deleted transaction | `{ reason }`; recomputes affected order metrics and refuses invalid state. |

The shared preview route takes an `action` discriminator matching the explicit apply route (for example `UPDATE_FIELDS`, `STATUS_TRANSITION`, `STATUS_FORCE_SET`, `SOFT_DELETE`, or `RESTORE`). Each write itself has its own endpoint; there is no generic command endpoint.

## Preview and stale data

Preview is not a reservation and does not lock rows. It returns:

```json
{
  "type": "ORDER",
  "subjectId": 123,
  "subjectCode": "...",
  "action": "UPDATE_FIELDS",
  "before": { "status": "...", "totalQuantity": 5 },
  "after": { "status": "...", "totalQuantity": 6 },
  "impact": {
    "linkedTrips": 1,
    "inventoryTransactions": 2,
    "affectedOrders": 1,
    "affectedHubs": []
  },
  "reasonRequired": true
}
```

At apply, the service starts a transaction, locks the subject and related order rows, re-reads current values, validates the requested action against those values, recomputes derived metrics, and writes the mutation plus audit. It does not trust or replay the preview's `before` object. If an intervening write changed a value, the audit's before snapshot records the latest value and the requested valid change is applied to that current state.

**Current gap:** preview currently returns before/after plus linked trip and transaction counts for orders, but it does not yet provide a complete projection of affected sibling waybills, Hub balances, and recalculated transaction rows. Complete the A-09 projection before accepting wide-impact operations.

## Transaction and audit sequence

```text
BEGIN TypeORM transaction
  lock subject + related order-code siblings
  re-read current rows
  validate role, reason, lifecycle edge, and resulting inventory
  update order / trip / original inventory transaction
  recompute affected order totals and inventory state
  write summary activity event
  INSERT detailed before/after row into super_admin_intervention_audit
COMMIT
after commit: invalidate cache and refresh derived Hub snapshots
```

The detailed audit table is append-only and has a database mutation-prevention trigger. Audit writes must not be caught and ignored. Activity feed entries contain concise event information; they do not substitute for the detailed audit. Derived Hub snapshots are not part of the domain transaction. For the intervention order-metric API, related snapshots are refreshed asynchronously after commit so summary aggregation cannot leave the client waiting on an already-committed mutation. If durable processing across process restart is required, move this refresh to a durable job rather than relying on an in-process promise.

## Lifecycle and inventory rules

- `status-transition` accepts only explicitly mapped current-to-next state edges.
- `status-force-set` has a distinct route, action name, reason, preview, audit entry, and status allowlist.
- Force-set changes only the status field. It must not silently execute the side effects of a normal transition; if status-dependent side effects are required, define and preview them explicitly before implementation.
- Editing/deleting/restoring an inventory transaction recalculates linked order totals from active transactions under lock. Reject a result with negative available stock.
- Negative quantity may be valid for a signed `ADJUSTMENT`; other transaction types reject it. Negative weight/volume must be rejected unless a transaction-type rule explicitly allows it.
- Recalculation of sibling `remainingQuantity` values must be deterministic by transaction chronology and remain in the same transaction. This remains an implementation gap in the current MVP.
- Soft-deleted rows remain discoverable for audit/restore. The UI/API must indicate which operations are allowed for a deleted record.

## Audit data shape

Each intervention audit row records:

| Field | Meaning |
|---|---|
| entity type, subject id/code, action | Which single business object and action were performed |
| actor user id/email/role | Authenticated SUPER_ADMIN identity |
| reason and creation time | Required explanation and server-recorded timestamp |
| before data, after data | Detailed persisted snapshot; append-only |
| impact | Affected order/Hub/transaction summary and derived results |

Do not store bearer tokens, passwords, or other credentials in audit/activity payloads. The database schema migration and table/sequence registration live in the backend migration, `scripts/railway-db-sync.mjs`, and the DB-sync skill. The migration must be applied only through the normal migration path in the selected environment.

## Implementation alignment and outstanding gaps

| Requirement | Current MVP state |
|---|---|
| Separate admin namespace and action-specific write routes | Implemented locally |
| SUPER_ADMIN API role guard | Implemented; targeted local 401/403 checks are part of E2E evidence |
| Reason validation with concrete runtime DTO | Implemented in current worktree |
| Audit and domain writes in one transaction | Implemented for direct intervention service writes and order override; rollback-on-audit-failure still needs fault-injection coverage |
| Preview then re-read current data on apply | Implemented; stale-preview E2E verifies latest before snapshot |
| Soft delete and restore for source transactions | Implemented and UI-tested |
| Detailed append-only audit / concise activity feed | Detailed audit is append-only; trip/transaction activity still contains too much detail (A-11) |
| Full impact preview | Incomplete (A-09) |
| Rebuild sibling remaining quantities | Incomplete (A-10) |
| Negative weight/volume rules | Incomplete (A-12) |
| Prompt response after order metric edit | Fixed locally by async related-Hub snapshot refresh; timed E2E included |

See [`API_AUDIT.md`](./API_AUDIT.md) for backend-wide findings and [`TEST_EVIDENCE.md`](./TEST_EVIDENCE.md) for the exact local test run and artifacts.
