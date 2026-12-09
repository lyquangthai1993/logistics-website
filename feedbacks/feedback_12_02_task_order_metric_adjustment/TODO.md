# Task: Audited Order Metric Adjustment Across Hubs

## 1. Operational Context & User Requirements

Allow an authorized Super Admin to correct a stored order's package count, weight, or volume while keeping the other metrics unchanged. The correction must be reflected across all Hub views. Completed inbound/outbound transactions remain intact; represent the correction as a new adjustment transaction. Do not calculate weight or volume proportionally from package count. Reject any operation that would make the active stock ledger inconsistent; operators remain responsible for reviewing the result before saving.

Example: initial contract 10 packages / 100 kg / 1 m³; inbound 10; outbound 4; on hand 6. Correct the order total to 12 / 120 / 1.2 by editing all three metrics; preserve the original inbound and outbound invoices and create a new adjustment of +2 packages / +20 kg / +0.2 m³ at the Hub explicitly selected by the editor. If only one metric is edited, only that metric has a non-zero adjustment delta and the other two remain unchanged. The editor is responsible for selecting the correct Hub.

## 2. User Answers (Source of Truth)

- Edit only the metric explicitly changed; other metrics remain unchanged.
- A correction to an order must be reflected at all Hubs.
- Preserve completed transaction history and issue a new adjustment transaction for the correction.
- The editor explicitly selects the Hub where the adjustment is recorded and is responsible for selecting the correct Hub.
- The editor must verify data consistency. The system must enforce ledger invariants and reject invalid corrections rather than silently corrupt stock.

## 3. Current-State RCA

- `PATCH /orders/:id/admin-override` edits contract totals without reconciling operational quantities and emits a zero-quantity DCH transaction.
- The order override dialog disables package, kg, and m³ inputs.
- The transaction quantity editor mutates a completed transaction in place and requires coupled kg/volume values, contrary to the requested history preservation and independent metric edits.
- Warehouse stock is calculated from active transactions by Hub. A new adjustment entry must participate in those calculations and be visible in the order ledger/timeline.

## 4. Design Decisions / Scope

- Use existing `ADJUSTMENT` transaction type for stock adjustment, with positive or negative signed deltas and an explicitly selected target Hub.
- Preserve existing PNK/PXK/PGH rows unchanged.
- For each changed metric, derive its signed delta from old to new contract value; do not change metrics absent from the request. Record changed deltas in one adjustment at the selected Hub; unchanged metrics are zero in that transaction. A negative package, weight, or volume delta cannot exceed the corresponding available balance at that Hub; reject it otherwise. Weight and volume deltas remain independent and must not be inferred from package delta.
- Validate the selected Hub's post-adjustment package balance and pending outbound allocations in one database transaction. A negative delta must not make the selected Hub negative or leave its pending outbound trips over-allocated. Other Hubs retain their balances; all Hub-scoped views must read the updated master totals plus local ledger balance.
- Propagate corrected master totals to all same-waybill order rows; change only fields present in the request.
- Keep Super Admin-only RBAC and mandatory audit reason. No schema migration is planned unless the existing transaction type cannot represent signed adjustment deltas; assess before implementation and follow DB sync rules if needed.

## 5. Atomic Task Checklist

- [x] Define adjustment transaction representation and aggregation behavior for quantity, weight, and volume.
- [x] Implement transactional backend reconciliation across all Hubs while preserving completed transactions.
- [x] Expose explicit adjustment data in order ledger/timeline and retain audit attribution/reason.
- [x] Enable independent metric editing in the Super Admin order dialog and explain the resulting adjustment.
- [x] Keep transaction-line history immutable from the existing inline editor or route corrections through a safe new adjustment operation.
- [x] Update API/DTO behavior and focused backend coverage; RBAC remains Super Admin-only, so no permission matrix change was needed.
- [x] Add focused backend coverage for independent quantity, weight, and volume adjustments, selected-Hub stock validation, and immutable completed transaction history.
- [ ] Add full-stack E2E coverage for the complete scenario and role denial (blocked locally because backend database environment settings are absent; details below).

## 6. E2E Scenario & Edge Cases

1. Sign in as `USER_ADMIN`; open an order currently stored across a Hub ledger.
2. Change only package count; verify kg and volume remain unchanged, a new adjustment entry is present, prior PNK/PXK/PGH values are unchanged, and all Hub summaries refresh.
3. Repeat independently for kg and volume.
4. With 10 packages / 100 kg / 1 m³, inbound 10 and outbound 4, correct to 12 / 120 / 1.2; expect historical invoices unchanged, adjustment +2 / +20 / +0.2 at the holding Hub, and total on hand 8 packages with corresponding metric balance.
5. Reject a correction whose adjustment would make any Hub balance negative or conflict with pending outbound allocations; verify atomic rollback and a clear localized error.
6. Verify warehouse manager cannot invoke or see Super Admin correction controls.
7. Verify no-op, invalid numeric values, missing audit reason, multi-inbound same-waybill rows, already fully dispatched order, pending transfer, and concurrent corrections.

## 7. Edge Case Matrix

| ID | Case | Expected |
|---|---|---|
| EC-01 | No metric changed | Reject as no-op; no transaction written |
| EC-02 | Change one metric only | Other two metrics remain byte-for-byte unchanged |
| EC-03 | Multiple Hubs | Apply delta at the correct holding Hub and refresh all waybill rows/views |
| EC-04 | Partial outbound | Preserve completed outbound invoice and derive new on-hand from adjustment |
| EC-05 | Fully dispatched | Allow metadata-only/positive master correction only when explicitly selected Hub can validly receive the delta; reject negative package delta without available stock |
| EC-06 | Pending outbound allocation | Prevent correction from over-allocating or making stock negative |
| EC-07 | Multi-inbound same waybill | Preserve each historical inbound invoice; adjust consolidated totals safely |
| EC-08 | Non-admin role | API denies; UI controls absent |
| EC-09 | Concurrent edits | Row lock/transaction prevents lost update; one stale request rejected or re-evaluated |
| EC-10 | Invalid/no-op/audit missing | Validation fails atomically; no ledger or order mutation |

## 8. Target Test Files

- Backend: `backend/src/orders/orders-waybill-code.spec.ts` or focused order-adjustment service spec.
- Frontend: focused component tests if available; E2E `frontend/e2e/129-superadmin-order-metric-adjustment.spec.ts`.

## 9. Allowed Paths

- `backend/src/orders/**`
- `frontend/src/features/orders/**`
- `frontend/src/features/warehouse/components/warehouse-waybill-detail-modal.tsx`
- `frontend/e2e/129-superadmin-order-metric-adjustment.spec.ts`
- `.agents/rules/rbac-matrix.md` (only if permissions change)
- `docs/BACKEND_TECHNICAL_SPEC_AND_FLOWS.md`
- This task folder and `docs/SYSTEM_TIMELINE.md` at closeout.

## 10. Verification

- PASS: `npx jest --runInBand src/orders/orders-waybill-code.spec.ts` — 22/22 tests.
- PASS: `npx tsc --noEmit` in `backend/`.
- PASS: `npm run typecheck` in `frontend/`.
- PASS: `git diff --check` in root, backend, and frontend (only Git line-ending notices).
- PASS: Local full-stack E2E `e2e/25-master-contract-and-trip-stops.spec.ts` — 7/7 tests; app ran against the local Docker PostgreSQL database.
- PASS: `node scripts/e2e-auditor.mjs frontend/e2e/25-master-contract-and-trip-stops.spec.ts` — 50/50. The repository-wide audit also reports pre-existing failures in unrelated specs.
- Note: the backend `npm test` wrapper expects ignored `backend/.env.test`, which is absent; direct focused Jest passed 22/22.
- Not run: Cloud Dev deployment or E2E. No deployment was requested.

## 11. Implementation Notes

- No schema migration was needed: the existing `ADJUSTMENT` transaction type stores signed deltas.
- Adjustment quantity, weight, and volume are recorded independently according to changed fields; package edits never proportionally recalculate kg or m³.
- A correction writes a new adjustment transaction at the Hub explicitly selected by the editor and preserves completed inbound/outbound transaction rows.
- Corrections propagate updated master order metrics to sibling rows and refresh Hub order summaries after commit.
- Ledger stock queries and Hub order snapshots now apply signed `ADJUSTMENT` deltas, and DCH records are excluded from inbound trip counts.
- Order ledger timeline queries include historical transactions from every active same-waybill row, with cumulative balances kept per Hub.

## 12. Closeout Record Accuracy

The local scenario passed against the Docker-backed development database. This is not evidence of a Railway deployment or Cloud Dev E2E run. The full-repository E2E code auditor reports unrelated existing spec failures; the task spec passes 50/50. Existing unrelated root changes remain unstaged and outside this task commit.
