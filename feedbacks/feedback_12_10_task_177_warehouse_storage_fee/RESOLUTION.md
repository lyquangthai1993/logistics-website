# Task 177 — Dev release and verification record

**Recorded:** 2026-12-11 (Asia/Saigon)  
**Dev release:** verified  
**Overall QA:** incomplete; the full acceptance matrix is not signed off.  
**Production:** not changed.

## Delivered to Dev

- Backend PR [#130](https://github.com/lyquangthai1993/logistics-website-backend/pull/130) merged as `d2c2abe9131e950787eb7960183ca4da2ef830cf`.
- Frontend PR [#224](https://github.com/lyquangthai1993/logistics-website-frontend/pull/224) merged as `1840b583cae4b7478f3a11775db2cca647299d4e`.
- Root PR [#161](https://github.com/lyquangthai1993/logistics-website/pull/161) merged as `3b538d6e8d80c646fdea8e4e3f24cca1e086b8fb`; root gitlinks point to the corresponding backend/frontend merge commits.
- Railway Dev backend deployment `9baadc63-b6a7-476a-8f01-11ff754e848e`: `SUCCESS`, commit matches backend Dev SHA, active deployment ID equals latest deployment ID.
- Railway Dev frontend deployment `0bdc1b33-9509-437e-91a2-8e8b2b2d0e2e`: `SUCCESS`, commit matches frontend Dev SHA, active deployment ID equals latest deployment ID.
- Backend health returned HTTP 200. Frontend returned HTTP 307 to `/auth/sign-in` without a session.
- The additive storage-fee migration was exercised by the Cloud Dev E2E, which created fee configuration and an activation snapshot successfully.

## Verification evidence

- Backend `npm run build`: passed.
- Backend storage-fee calculator suite: 15/15 passed.
- Frontend `npm run typecheck`: passed.
- Frontend production build: passed.
- Task 177 local Playwright E2E: 1/1 passed against worktree services on ports 4100/4101.
- Task 177 Cloud Dev Playwright E2E: 1/1 passed against the Railway Dev domains. It asserted a non-empty report row, 1,000.5 kg, first-day free fee of 0 VND, cross-Hub request forbidden (403), and numeric zero in the Excel workbook without a formula. Business-API cleanup completed and the test's cleanup assertion passed.
- `node scripts/e2e-auditor.mjs` for the Task 177 spec: 50/50, zero Auto-FAIL findings.
- Screenshot: [screenshot_storage_fee_report_nonempty.png](./screenshot_storage_fee_report_nonempty.png), captured from the Cloud Dev E2E.

## Fixes made during review

- Resolve Hub ID from either `user.hubId` or `user.hub.id` so warehouse report loading and export are enabled for the assigned Hub.
- Ignore stale report/config requests, and reset report pagination after date changes.
- Preserve valid storage-fee calculations for quantity-only adjustments and sibling-order consolidation.
- Protect opening balances from deletion or rollback of ledger entries below the activation watermark.
- Serialize activation with new order creation and acquire order locks before the Hub lock to avoid inbound/activation deadlocks.
- The backend Codex review on final commit `e4617da4` completed with no unresolved findings.

## Remaining QA scope

This record confirms the Dev release and the scoped report/config/export flow only. The independent QA verdict for the whole feature remains `FAIL/INCOMPLETE`: many accepted FIFO, partial dispatch, Hub transfer, effective-date, legacy inventory, rounding, pagination, RBAC, warning, and performance cases have not been exercised. Do not label the full feature or acceptance matrix `PASS`, `VERIFIED`, or `CLOSED` until those cases are covered and independently accepted.

No Production deployment or Production database operation was performed.
