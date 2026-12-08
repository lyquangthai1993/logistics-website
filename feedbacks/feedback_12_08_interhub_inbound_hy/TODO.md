# Feedback: Nhập chuyến trung chuyển và bốc dọc đường tại Hưng Yên

## Lifecycle

- **State:** `DEV_VERIFIED_SCOPE`
- **Stage:** Intake, user clarification, evidence review, and implementation authorized by the user's explicit request to redo the requirement.
- **Owner:** Warehouse domain / product owner for final acceptance; backend and frontend coders after readiness.
- **Risk:** High — order lifecycle, inventory ledger, trip-stop state, receipt history, and warehouse-scoped permissions.
- **ADLC:** Not applicable.
- **Source:** User feedback and attached screenshot in the conversation (Polaris Hub - Hưng Yên, order `MCD2612-0001`). The image was not copied into this folder because its provenance is a conversation attachment rather than the task's Telegram image file ID.

## User-confirmed operational decisions

1. For trip `SD2796` from HCM to HY, Hưng Yên's warehouse account performs roadside pickup because the added cargo is brought back to HY.
2. The inbound transfer trip at HY should work like a normal inbound trip: the HY operator can add or remove rows through the regular inbound workflow.
3. Roadside pickup should have a clear, friendly form similar to warehouse inbound/outbound: enter roadside pickup point and cargo, show the current receiving Hub, and confirm adding it to the trip.
4. A transfer trip may have been created by an account from another Hub. Its creator being remote must not prevent the receiving Hub's authorized warehouse account from operating its inbound stop.
5. An inbound receipt for HY must contain only cargo actually received at HY. In the reported case these are `LTL2612-0091` and `MCD2612-0001`, not all three rows from the original HCM dispatch manifest.
6. After HY confirms receipt, both reported orders must show the stored/inbound state at HY, not `Đã xuất kho` or `Đang vận chuyển`.

## Observed evidence and initial analysis

- Screenshot shows `MCD2612-0001` in the Polaris Hub - Hưng Yên warehouse orders view with status `Đang vận chuyển`; expected: `Lưu kho` after HY receives it.
- Current backend roadside append path creates an order with `status: 'IN_TRANSIT'`, `currentHubId: null`, and a trip association. This is consistent with cargo being on the truck before receipt; the regression to investigate is what inbound confirmation and the receiving-Hub order view do afterward.
- Current inbound receipt path has trip and inventory-transaction history logic. Preserve historical receipts for quantities actually received, while excluding original dispatch rows that were never received at this stop.
- No production data or the reported trip was modified during intake.
- Root, backend, and frontend are on different feature branches and have unrelated dirty/untracked changes. Do not switch branches or mix this task into those changes. Establish isolated task branches/worktrees before coding.

## Expected-inbound trip logic checked on `dev`

- Latest fetched root `origin/dev` is merge `dbd59c0e` / PR #140 (documentation and task-risk notes); latest backend `origin/dev` is merge `36c7936` / PR #115 with code commit `9358a9e`, which keeps pending outbound drafts included in on-hand order metrics; latest frontend `origin/dev` is merge `22325ed` / PR #188, which updates inter-Hub transfer labels.
- The inbound-list rule relevant to this scenario is earlier backend commit `7544b42`: outbound transfer drafts create destination stops for editing but must stay hidden from the receiving Hub until the source confirms dispatch. The pending inbound allocation work is in `33291a4`.
- The Phú Yên record in the local dev-copy DB is `Xe Bo Phú Yên`, Hub ID `39`, level `2`. No warehouse test user is assigned to that Hub, so the new Playwright scenario provisions a short-lived warehouse account through the admin API and deletes it in test cleanup.
- UI/API inspection showed the roadside append API already supports an editable pending destination stop. The UI action was only rendered inside the regular inbound grid branch; mixed/multi-stop trips use the tally table and therefore hid that action. The UI change moves the action to the shared editable-transfer area, leaving the received-row and Hub-stop permission rules intact.

## Write scope (proposed)

- **Backend:** inbound trip manifest/receipt selection, confirmation transitions, Hub-scoped inventory and trip-stop handling, roadside-appended order receipt status; only change persistence/schema if analysis proves it necessary.
- **Frontend:** HY inbound-trip editing to follow the normal inbound row workflow (add/remove), with a clear roadside-pickup form similar to warehouse inbound/outbound, accurate received-row state, and receipt contents/status presentation.
- **E2E:** Add regression coverage for remote-created transfer trips, HY roadside additions, selective receiving, receipt contents, stored status, and Hub authorization.
- **Docs:** Update RBAC matrix, audit/timeline, and resolution records only if the finalized implementation changes their governed behavior.
- **Explicitly out of scope:** altering original HCM outbound manifests or receipts; changing other Hub stops; modifying unrelated order/report metrics; deployment or live-data repair for `SD2796` without a separate authorization.

## Acceptance criteria

- [x] `warehouse_hyn_new` (Hub ID 99 on Dev) can operate the Hưng Yên receiving stop of an inter-Hub trip created by HCM (local and Cloud Dev E2E).
- [x] Hưng Yên can add a roadside-picked order and remove unreceived rows through the inbound workflow (local and Cloud Dev E2E).
- [x] Confirming receipt records only received quantities and the roadside order displays `LƯU KHO` at the receiving Hub (local and Cloud Dev E2E). Original reported codes were not modified.
- [x] A row on the original HCM dispatch but not received at Hưng Yên is excluded from its receipt (local and Cloud Dev E2E with isolated generated data).
- [ ] Printing or reopening the completed HY inbound receipt continues to show the same actually received orders and quantities, even after later outbound activity.
- [ ] A partial receive keeps unreceived rows and the trip stop pending; completing the stop follows the established completion and read-only rules.
- [ ] Hub-scoped write restrictions and completed-stop locks remain enforced by the backend and reflected in the UI.
- [x] For an outbound trip with an expected receiving stop at Xe Bo Phú Yên (Hub 39, level 2), the destination stop is absent while the source is a draft and available after HCM dispatch (local and Cloud Dev E2E).
- [x] On a dispatched multi-destination trip, the Phú Yên warehouse account can add roadside cargo; it is scoped to Phú Yên, included in the Phú Yên receipt, and displays `LƯU KHO` afterward (local and Cloud Dev E2E).
- [x] The round-trip warehouse flow works in both directions: HCM dispatches to Hưng Yên and `warehouse_hyn_new` receives/stores; Hưng Yên dispatches received cargo back to HCM and HCM receives/stores it (local and Cloud Dev E2E).
- [x] HCM can create six rows from **Mới hoàn toàn** with three delivered to Hưng Yên and three to Đà Nẵng; each expected inbound Hub receives only its own rows, can append roadside cargo, and prints a four-row receipt (local and Cloud Dev E2E; Cloud trips SD2859/SD2860).
- [x] Follow-up UI: record roadside cargo in a compact editable table with add/remove row controls, keep optional cargo details available, and display the “Dỡ tại kho này” summary once. Local E2E and Cloud Dev 3-to-2 multi-destination E2E passed; see [step-by-step UI guide](HUONG_DAN_UI_BOC_HANG_DOC_DUONG_STEP_BY_STEP.md) and `screenshots/cloud-dev-roadside-ui-3-to-2/`.

## Write-scope dependencies / decisions

- No DB schema change is currently presumed. If code analysis shows that per-stop receipt attribution cannot be represented by the existing transaction ledger, stop before changing entities or generating/running a migration; document the data impact and obtain explicit approval as required by `AGENTS.md`.
- Received rows remain visible and immutable under the existing partial-inbound invariant; confirmation submits only pending rows. An unreceived source allocation omitted at HY stays in the HCM manifest but is absent from HY's receipt.
- Confirm the intended status semantics for partial quantities: the warehouse list should use its existing consolidated stock/status rules and must not mark an order fully stored if the actual remaining quantity is still on the truck.

## Test seams and execution plan

- Use `warehouse_hyn_new` for Polaris Hub - Hưng Yên in the requested round-trip check (the password matches the super-admin test credential); use the HCM-specific warehouse account for HCM operations. Verify the account Hub mapping before running.
- Inspect and extend relevant suites: `34-feedback-06-10-two-step-transit-workflow`, `90-feedback-16-10-task-87-partial-inbound-single-order`, `93-feedback-19-10-task-91-consolidate-multi-inbound`, inbound receipt history suites, and current trip storage/multi-destination coverage.
- Local regression scope: inbound trip list/detail/edit, roadside append, selective and full inbound confirmation, receipt print/reopen/history, warehouse orders status, outbound availability, other Hub stop isolation, completed-stop read-only, and relevant role denial.
- Before any release: local services and local Playwright E2E plus auditor must pass; after authorized Dev release, verify Railway deployment commit/status/cutover/health and repeat Cloud Dev E2E plus auditor and task-specific non-empty evidence.

## E2E flow

1. Create or select an HCM-to-HY transfer trip with at least two originally dispatched rows, using an HCM-scoped account.
2. Log in as `warehouse_hyn_new`; open the inbound transfer trip created by the other Hub account.
3. Verify the inbound screen uses the normal editable inbound workflow and contains the expected inbound rows.
4. Add roadside order `MCD2612-0001` (or unique generated test data) and verify it is attached to the trip and initially remains in transit until HY confirms receipt.
5. Remove an unreceived row while the HY stop is pending; verify the removal is limited to the HY operation and does not rewrite the original HCM dispatch receipt.
6. Receive `LTL2612-0091` and the roadside order with their actual counted quantities; leave one original row unreceived for the selective-receive assertion.
7. Verify received orders are stored at HY and immediately available to the normal warehouse inventory/outbound flow; unreceived cargo remains pending/in transit.
8. Complete the inbound stop and print/reopen its receipt; assert only received rows and actual quantities appear.
9. Create an HCM draft trip with separate rows for Xe Bo Phú Yên (Hub 39) and Hưng Yên (Hub 3); assert the planned destination stop is hidden from Phú Yên before HCM dispatch and becomes visible after dispatch.
10. Log in as a temporary `WAREHOUSE_MANAGER` assigned to Xe Bo Phú Yên, open the expected inbound trip, verify the multi-stop tally view and roadside action, add a roadside order, and assert it is attached to the same trip and remains in transit.
11. Confirm the Phú Yên receipt and verify it contains the Phú Yên source order plus roadside order, excludes the Hưng Yên destination row, and shows the roadside order as stored at Phú Yên.
12. With `warehouse_hyn_new`, create and dispatch a return trip from Hưng Yên to HCM using an order received at Hưng Yên.
13. Log in as the HCM warehouse account, receive the return trip, and verify its receipt and stored status at HCM.
14. Roll back the test trips and delete generated orders and any temporary local test account.
9. Perform a later outbound action for a received order, then reopen the HY receipt and verify its history remains unchanged.
10. Verify another Hub's account cannot write to the HY stop and the completed HY stop is read-only for warehouse operators.

## Edge-case matrix

| # | Case | Expected result |
|---|---|---|
| 1 | Transfer trip created by HCM account, received by HY WM | HY WM can operate only the HY-scoped stop |
| 2 | Original HCM manifest has 3 rows, HY receives 2 | HY receipt contains exactly those 2 received rows |
| 3 | Roadside order appended at HY | `IN_TRANSIT` before receipt; `Lưu kho` at HY after confirmation |
| 4 | One row received, other rows skipped | Received row stored; skipped rows remain unreceived and trip stop pending |
| 5 | Partial quantity received | Ledger and receipt show actual count; remaining quantity is not fabricated as stored |
| 6 | Remove an unreceived row from pending HY stop | Row removal applies only to permitted HY trip operation; original dispatch record/receipt unchanged |
| 7 | Attempt to remove an already received row | Rejected/disabled under received-row immutability invariant |
| 8 | Print receipt after later outbound movement | Historical HY received rows/quantities remain stable |
| 9 | Non-HY warehouse account attempts HY write | Backend denies operation; no ledger mutation |
| 10 | HY stop completed, then operator attempts edits | Backend rejects writes and UI is read-only |

## Current blockers / readiness

- The user explicitly authorized implementing the clarified add/remove inbound workflow; this supersedes the intake approval hold for this scope.
- Implementation is isolated in `C:\Users\Lenovo\.codex\worktrees\169-interhub-inbound\logistics-website`; original root/backend/frontend worktrees remain untouched.
- The reported live trip `SD2796` was not modified.
- Local services and focused Playwright suite (2/2), frontend typecheck and production build, backend build, `git diff --check`, and task-only E2E auditor (50/50, 105 assertions) pass. The full-suite audit still reports pre-existing failures in unrelated E2E specs.
- Cloud Dev backend `b34dba7` and frontend `f6f5a72` reached `SUCCESS`, SHA match, active cutover, backend health 200 and frontend 307. Focused Cloud E2E passed 2/2 after the final frontend deployment with the Dev `warehouse_hyn_new` account; final screenshots are in `screenshots/cloud-dev-final/screenshot_*_verified.png`.
- Three additional acceptance items remain for separate coverage: receipt history after later outbound activity, stop-pending/read-only completion behavior, and cross-Hub / completed-stop write denial.
