# Task 169 — Inter-Hub inbound and roadside pickup

## 1. Root cause

- The transfer inbound flow rendered the roadside pickup action only for the regular inbound grid. Multi-destination trips use the tally view, so a receiving Hub such as Xe Bo Phú Yên could not add roadside cargo from that screen.
- The receipt code previously fell back to trip allocations when the current Hub had no inbound ledger rows. A transfer manifest can include rows for other destination Hubs, so this could print cargo that was not actually received at the current stop.
- A roadside pickup is cargo loaded onto the truck. It must not be treated as warehouse stock until the receiving Hub confirms the inbound receipt.

## 2. Implemented behavior

- The roadside pickup action is available on editable transfer receiving stops, including the multi-destination tally screen.
- The backend does not write a warehouse inventory transaction for roadside pickup. The row remains in transit until the receiving Hub confirms receipt.
- Inbound receipt data uses the receiving Hub's inbound ledger rows and filters to positive received quantities; it does not fall back to trip allocations for unreceived rows.
- After confirmation, the roadside order is represented in the receipt and the receiving Hub order list shows `LƯU KHO`.
- Expected inbound stops are hidden while the source trip is a draft and become available after the source confirms dispatch.
- The round-trip test uses `warehouse_hyn_new` for Hưng Yên receipt/outbound operations and the HCM warehouse account for the return receive. Hưng Yên dispatches received stock to HCM; HCM receives it and the order returns to `LƯU KHO`.
- The Hưng Yên and HCM Hub IDs are read from each authenticated account's `/auth/me` response. This avoids assuming local Hub IDs match Dev; `warehouse_hyn_new` is Hub 99 on Dev.

## 3. Invariants and scope

- A warehouse account may operate only its authorized Hub stop.
- Each stop receives and prints only cargo actually received there. Other destination rows remain outside that receipt.
- Roadside cargo stays in transit until receipt confirmation.
- No database schema or migration changes were made.
- The reported production trip `SD2796` and its real orders were not modified.

## 4. Local verification and evidence

- Local servers: started successfully with `npm run dev:ensure` (frontend 4000, backend 4001).
- Focused Playwright E2E: `frontend/e2e/169-interhub-inbound-hyn.spec.ts` — local 2/2 and Cloud Dev 2/2 passed, covering HCM → Hưng Yên → HCM and the Phú Yên expected inbound flow.
- Frontend typecheck: `npm run typecheck` — passed.
- Frontend production build and backend build — passed.
- Task-specific E2E Code Auditor: 50/50, PASS, 2 tests, 105 assertions.
- `git diff --check` — passed.
- `warehouse_hyn_new` credential preflight against Dev succeeded using the shared super-admin test password. No password is stored in this report.
- Railway Dev final deployment: backend `b34dba7` and frontend `f6f5a72` both reported `SUCCESS`, matching `origin/dev`, active cutover, backend HTTP 200 and frontend HTTP 307.
- The first Cloud E2E attempt exposed a test-only Hub ID assumption (`3` instead of the account's Hub `99`). The spec now reads Hub IDs from each authenticated user; rerun passed. Test teardown rolled back and removed the first attempt's generated data.
- Full-directory E2E auditor exited with failure due to unrelated legacy E2E specs; the task spec was audited separately and passed.
- Local frontend dev logs show a hydration mismatch and duplicate `null` React keys on warehouse pages. The tests completed, but the dev overlay appears in the Phú Yên screenshots; it was not traced as part of this feature change.
- Screenshots and the step-by-step test guide are in this feedback folder, including the final Cloud Dev evidence in `screenshots/cloud-dev-final/screenshot_*_verified.png`.

## 5. Impacted files

- `backend/src/orders/warehouse.service.ts`
- `frontend/src/features/warehouse/components/warehouse-editable-grid.tsx`
- `frontend/src/features/warehouse/components/warehouse-inbound-transfer-flow.tsx`
- `frontend/e2e/169-interhub-inbound-hyn.spec.ts`
- `feedbacks/feedback_12_08_interhub_inbound_hy/TODO.md`
- `feedbacks/feedback_12_08_interhub_inbound_hy/HUONG_DAN_TEST_NHAP_TRUNG_CHUYEN_VA_BOC_DOC_DUONG.md`
- `feedbacks/feedback_12_08_interhub_inbound_hy/screenshots/`

## 6. Follow-up

- This release was merged to Dev and the impact-selected Cloud E2E passed. Additional edge cases remain, as listed in `TODO.md`.
- Investigate the local development hydration mismatch and duplicate React keys separately.
- Complete additional cases listed in `TODO.md` before declaring all task acceptance criteria complete.

## 7. Follow-up — step-by-step evidence capture (2026-12-08)

- The multi-trip scenario now reuses one authenticated browser session per destination Hub to avoid Dev login throttling while preserving an isolated session for each Hub.
- Local verification after this test-harness update: focused multi-trip flow 1/1, full task spec 5/5, E2E auditor 50/50 (224 assertions), and frontend production build passed.
- The guide `HUONG_DAN_TEST_NHAP_TRUNG_CHUYEN_VA_BOC_DOC_DUONG.md` links 88 screenshots from the successful local run, including every major operation for the requested HCM → Đà Nẵng (3 lines) and HCM → Hưng Yên (2 lines) trip.
- Frontend E2E-only PR #193 merged to Dev at `4827e1ff`. The initial Railway build transiently failed while `next/font` loaded Google Font Merriweather; rebuilding from the same Dev source completed `SUCCESS` and active cutover. Frontend health returned 307 and backend health returned 200.
- The Cloud E2E for the latest test harness then passed 1/1 on that deployment. Task-specific auditor remained 50/50 (224 assertions). Cloud evidence contains 83 screenshots: three Hub login captures and ten receiving-operation captures for each of the eight receiving stops, in `screenshots/cloud-dev-step-by-step/`.
- The first Cloud attempt before session reuse was blocked by login throttling. Its test teardown completed, and its 66 partial screenshots were removed. The complete local 88-image run is preserved in `screenshots/local-step-by-step/`.

## 8. Follow-up — “Mới hoàn toàn” to multiple destination Hubs (2026-12-08)

- Added `frontend/e2e/169-new-intake-multi-hub-cloud.spec.ts` to exercise the requested **Mới hoàn toàn** source tab; the scenario does not use **Luân chuyển nội bộ**.
- HCM created six real rows split evenly between Hưng Yên and Đà Nẵng. Both receiving warehouse accounts saw the dispatched trip as expected inbound, each selected its own three rows, appended one roadside order, and confirmed a receipt with only its own four rows. Both appended orders finished at `LƯU KHO`.
- Local Playwright passed 1/1 after the final cleanup change; E2E auditor passed 50/50 (59 assertions). Frontend typecheck and production build passed.
- Cloud Dev after frontend PR #194: intake `SD2859`, outbound `SD2860`; Playwright passed 1/1. The E2E cleanup assertion passed. `warehouse_hyn_new` (Hub 99) and `USER_WAREHOUSE_DAD` (Hub 2) were used for receiving.
- Frontend commit `924bd4917ef26cd2b07334d00af56cc5f717e148` reached Railway Dev `SUCCESS` and active cutover; backend remained `SUCCESS` at `b34dba7ce5eff89db6628f4a3ff5ed43f713ce40`. Health checks returned backend HTTP 200 and frontend HTTP 307.
- The first automatic frontend build failed inside `next/font` while loading a Google Font. A new deployment for the exact merged GitHub SHA built successfully. No application UI/runtime source was changed for this retry.
- Per-step Cloud screenshots and the routing manifest are in `screenshots/cloud-dev-new-intake-multi-destination/`; local rerun evidence is in `screenshots/local-new-intake-multi-destination/`. SD2793 was used as a reference only and was not changed.
- Three earlier edge cases remain unchecked in `TODO.md`: historical receipt after later outbound activity, partial receive/completed-stop behavior, and Hub-scoped write denial.

## 9. Follow-up — roadside form table and duplicate unload summary (2026-12-08)

- Updated the roadside pickup modal to use a compact editable table with add/remove row controls, optional row details, fixed receiving Hub, and a bounded scroll area with a sticky header. The table follows the warehouse inbound entry pattern.
- Removed the duplicate “Dỡ tại kho này / Tiếp tục trên xe” block from the tally view and prevented the inactive inbound view/edit dialogs from showing stale summary content.
- Frontend PR [#195](https://github.com/lyquangthai1993/logistics-website-frontend/pull/195) merged to Dev. Railway frontend deployment reached `SUCCESS` and active cutover at merge SHA `28bed56d19341a81066b86040cdaac2def6af6e1`; backend stayed at `b34dba7ce5eff89db6628f4a3ff5ed43f713ce40`. Health checks: backend HTTP 200; frontend HTTP 307 to sign-in.
- Local E2E passed 1/1 against a clean feature build for the 3-Hưng Yên / 2-Đà Nẵng scenario. Frontend typecheck, production build, and task-specific E2E Code Auditor passed (50/50, 63 assertions).
- Cloud Dev E2E passed 1/1 against the active deployment: source trip `SD2863`, multi-Hub trip `SD2864`, then 3 Hưng Yên rows + 2 Đà Nẵng rows. Both receiving Hubs added one roadside row, confirmed only their own cargo, and the added orders reached `LƯU KHO`.
- The step-by-step Vietnamese operator guide and 16 Cloud Dev screenshots are in [HUONG_DAN_UI_BOC_HANG_DOC_DUONG_STEP_BY_STEP.md](HUONG_DAN_UI_BOC_HANG_DOC_DUONG_STEP_BY_STEP.md) and `screenshots/cloud-dev-roadside-ui-3-to-2/`.
- Three separate acceptance gaps in TODO remain open: historical receipt after later outbound activity, partial receive/completed-stop behavior, and Hub-scoped write denial.
