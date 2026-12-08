# Resolution: Roadside Modal UI and E2E Intake Setup

**Date:** 2026-12-08
**Environment:** Railway Dev
**Status:** UI change and selected Dev verification complete. The user-excluded roadside-add case was not rerun after the instruction to omit it.

## Delivered

- Refined the roadside append dialog with a distinct overlay and surface, a wider primary cargo table, and optional details in an expandable row.
- Updated the E2E source-order setup to create rows in the HCM warehouse **“Mới hoàn toàn”** UI before outbound dispatch.
- Kept destination receiving on its existing trip intake flow, as clarified by the user.

## Release records

- Frontend UI PR [#196](https://github.com/lyquangthai1993/logistics-website-frontend/pull/196) merged to `dev`; merge commit `36e609971c65e1e12a67053450dfcddddbf64fc8`.
- E2E setup PR [#197](https://github.com/lyquangthai1993/logistics-website-frontend/pull/197) merged to `dev`; merge commit `ed52578216448c316b888e333dc3c17f9c6eb3fa`.
- Frontend Railway deployment `4db8f0f2-0ba1-4b7d-8413-bdc65a38cc71` is SUCCESS and active at commit `ed52578216448c316b888e333dc3c17f9c6eb3fa`.
- Backend Railway deployment `87228b72-c358-40b7-9ac0-27025600c240` is SUCCESS and active at commit `b34dba7ce5eff89db6628f4a3ff5ed43f713ce40`.
- Backend health returned HTTP 200. Frontend root returned HTTP 307 to `/auth/sign-in`.

## Verification

- Local: 2 approved E2E cases passed after the setup change: Hưng Yên receiving multiple trips, and an HCM trip with rows for Hưng Yên and Đà Nẵng.
- Cloud Dev after the latest deployment: the same 2 approved E2E cases passed.
- TypeScript typecheck passed.
- E2E Code Auditor: 50/50, 226 assertions, 0 Auto-FAILs.
- The complete E2E spec was intentionally not run after the user's instruction. No roadside-add scenario was executed after that instruction; therefore this report does not claim full-spec E2E coverage for the modal.

## Evidence

- Local selected-case captures: `screenshots/local-approved/`.
- Cloud Dev selected-case captures: `screenshots/cloud-dev-post-merge/`.
- Earlier local modal layout captures requested by the user: `screenshots/local-modal-form.png` and `screenshots/local-modal-expanded-details.png`. They are visual references only; the roadside-add situation was not retested after the exclusion instruction.

## Affected files

- `frontend/src/features/warehouse/components/warehouse-append-order-modal.tsx`
- `frontend/e2e/169-interhub-inbound-hyn.spec.ts`

No backend source or database schema changes were part of this follow-up.
