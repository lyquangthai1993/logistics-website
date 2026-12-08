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

## 3. Invariants and scope

- A warehouse account may operate only its authorized Hub stop.
- Each stop receives and prints only cargo actually received there. Other destination rows remain outside that receipt.
- Roadside cargo stays in transit until receipt confirmation.
- No database schema or migration changes were made.
- The reported production trip `SD2796` and its real orders were not modified. The task is not yet deployed.

## 4. Local verification and evidence

- Local servers: started successfully with `npm run dev:ensure` (frontend 4000, backend 4001).
- Focused Playwright E2E: `frontend/e2e/169-interhub-inbound-hyn.spec.ts` — 2/2 passed, covering HCM → Hưng Yên → HCM and the Phú Yên expected inbound flow.
- Frontend typecheck: `npm run typecheck` — passed.
- Frontend production build and backend build — passed.
- Task-specific E2E Code Auditor: 50/50, PASS, 2 tests, 99 assertions.
- `git diff --check` — passed.
- `warehouse_hyn_new` credential preflight against Dev succeeded using the shared super-admin test password. No password is stored in this report.
- Full-directory E2E auditor exited with failure due to unrelated legacy E2E specs; the task spec was audited separately and passed.
- Local frontend dev logs show a hydration mismatch and duplicate `null` React keys on warehouse pages. The tests completed, but the dev overlay appears in the Phú Yên screenshots; it was not traced as part of this feature change.
- Screenshots and the step-by-step test guide are in this feedback folder. No Cloud Dev E2E or deployment has been performed.

## 5. Impacted files

- `backend/src/orders/warehouse.service.ts`
- `frontend/src/features/warehouse/components/warehouse-editable-grid.tsx`
- `frontend/src/features/warehouse/components/warehouse-inbound-transfer-flow.tsx`
- `frontend/e2e/169-interhub-inbound-hyn.spec.ts`
- `feedbacks/feedback_12_08_interhub_inbound_hy/TODO.md`
- `feedbacks/feedback_12_08_interhub_inbound_hy/HUONG_DAN_TEST_NHAP_TRUNG_CHUYEN_VA_BOC_DOC_DUONG.md`
- `feedbacks/feedback_12_08_interhub_inbound_hy/screenshots/`

## 6. Follow-up

- Cloud Dev deployment and full E2E remain pending.
- Investigate the local development hydration mismatch and duplicate React keys separately.
- Complete additional cases listed in `TODO.md` before declaring all task acceptance criteria complete.
