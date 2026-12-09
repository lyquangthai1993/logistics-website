# Resolution: Inter-Hub Intake UI and Dev Verification

**Date:** 2026-12-08
**Environment:** Local and Railway Cloud Dev
**Status:** Released to Dev and verified for the approved inter-Hub intake scenarios. The roadside-add situation shown in the latest user screenshot was excluded from all follow-up execution.

## Delivered

- Refined the roadside cargo dialog layout and removed a duplicated cargo-list heading and add-row action.
- Updated selected E2E setup so source orders are created from HCM warehouse **“Mới hoàn toàn”** before outbound dispatch.
- Kept destination receiving on the existing inbound trip flow, as confirmed by the user.
- Removed Astro Vista's remote Merriweather build dependency after Railway failed to parse Google's font response; that theme now uses a system serif stack.

## Release records

- Frontend PR [#196](https://github.com/lyquangthai1993/logistics-website-frontend/pull/196) merged to `dev`: `36e609971c65e1e12a67053450dfcddddbf64fc8`.
- Frontend PR [#197](https://github.com/lyquangthai1993/logistics-website-frontend/pull/197) merged to `dev`: `ed52578216448c316b888e333dc3c17f9c6eb3fa`.
- Frontend PR [#198](https://github.com/lyquangthai1993/logistics-website-frontend/pull/198) merged to `dev`: `81d75f318bc900e78ff39812944b122e1da44552`. Its Railway deployment failed during the `next/font/google` Merriweather fetch.
- Frontend PR [#199](https://github.com/lyquangthai1993/logistics-website-frontend/pull/199) merged to `dev`: `527b613fa927480847a7254b286ad712dab6a1d3`.
- Railway frontend deployment `f94cc251-91fb-480d-9409-f0013304472f`: **SUCCESS**, active/cut over, commit `527b613fa927480847a7254b286ad712dab6a1d3`.
- Railway backend deployment `87228b72-c358-40b7-9ac0-27025600c240`: **SUCCESS**, active, commit `b34dba7ce5eff89db6628f4a3ff5ed43f713ce40`.
- Health checks after cutover: backend HTTP 200; frontend HTTP 307 redirect to `/auth/sign-in`.

## Verification

- Local frontend production build: passed.
- Local TypeScript typecheck: passed.
- Local approved E2E scenarios: **2 passed**.
- Cloud Dev approved E2E scenarios after PR #199 cutover: **2 passed**.
- E2E Code Auditor: **50/50**, 226 assertions, 0 Auto-FAIL findings.
- Scenarios verified: Hưng Yên receives multiple HCM inter-Hub trips; one HCM trip addressed to Hưng Yên and Đà Nẵng is received with only each Hub's own rows.
- Source orders in both selected scenarios are created through **“Mới hoàn toàn”**.
- The roadside-add scenario shown in the latest screenshot was not opened or run after the user excluded it. The full E2E file was not executed.

## Evidence

- Local approved flow captures: `screenshots/local-approved/`.
- Cloud Dev approved flow captures from the prior safe Cloud run: `screenshots/cloud-dev-post-merge/`.
- Hưng Yên intake and receipt: `screenshots/local-approved/mixed-trip-hyn-inbound.png`, `screenshots/local-approved/mixed-trip-hyn-receipt.png`.
- Đà Nẵng intake and receipt: `screenshots/local-approved/mixed-trip-dad-inbound.png`, `screenshots/local-approved/mixed-trip-dad-receipt.png`.

These captures show approved receiving flows only; no roadside-add modal or excluded scenario is presented as acceptance evidence.

## Affected source

- `frontend/src/features/warehouse/components/warehouse-append-order-modal.tsx`
- `frontend/e2e/169-interhub-inbound-hyn.spec.ts`
- `frontend/src/components/themes/font.config.ts`
- `frontend/src/styles/themes/astro-vista.css`

No backend source or database schema changes were part of this follow-up.
