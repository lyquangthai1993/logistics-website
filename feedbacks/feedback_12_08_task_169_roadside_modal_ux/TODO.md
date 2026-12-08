# Feedback: Roadside modal UI polish

## Release status
- **UI PR:** [#196](https://github.com/lyquangthai1993/logistics-website-frontend/pull/196) merged to `dev` at `36e609971c65e1e12a67053450dfcddddbf64fc8`.
- **E2E PR:** [#197](https://github.com/lyquangthai1993/logistics-website-frontend/pull/197) merged to `dev` at `ed52578216448c316b888e333dc3c17f9c6eb3fa`.
- **UI cleanup PR:** [#198](https://github.com/lyquangthai1993/logistics-website-frontend/pull/198) merged to `dev` at `81d75f318bc900e78ff39812944b122e1da44552`.
- **Railway build fix PR:** [#199](https://github.com/lyquangthai1993/logistics-website-frontend/pull/199) merged to `dev` at `527b613fa927480847a7254b286ad712dab6a1d3` after PR #198's Railway build failed while downloading Google Merriweather.
- **Scope:** Polish the roadside cargo modal, remove its duplicate heading/add-row action, and create inter-hub source rows through the “Mới hoàn toàn” UI.

## Completed locally
- [x] Separate the append form visually from the inbound trip dialog.
- [x] Reduce primary table columns and move optional cargo details into the expandable row.
- [x] Group trip context, route guidance, list title, and add-row action.
- [x] Update E2E selectors and capture local screenshots.
- [x] Create source rows through “Mới hoàn toàn” in the selected E2E scenarios.
- [x] Local selected E2E: 2 passed (multiple Hưng Yên trips; one HCM trip to Hưng Yên and Đà Nẵng).
- [x] TypeScript typecheck and E2E Code Auditor (50/50, 226 assertions) passed.
- [x] Remove duplicate roadside list heading and add-row action; local production build passed.
- [x] Local safe E2E: 2 passed after duplicate cleanup.
- [x] Exclude the roadside-add situation shown in the latest user screenshot from all follow-up test execution.

## Pending
- [x] Railway frontend deployment for `ed52578216448c316b888e333dc3c17f9c6eb3fa` reached SUCCESS and cut over.
- [x] Reran only the two approved Cloud Dev E2E scenarios against the PR #197 deployment.
- [x] Resolve the PR #198 build blocker by removing the remote Merriweather loader from Astro Vista and using a system serif stack.
- [x] Verify PR #199 deployment reaches SUCCESS and cuts over.
- [x] Rerun only the two approved Cloud Dev E2E scenarios against the PR #199 deployment.
- [x] Record final deployment and test evidence.

## Dev verification
- Frontend deployment: `f94cc251-91fb-480d-9409-f0013304472f`, SUCCESS and active at PR #199 commit `527b613fa927480847a7254b286ad712dab6a1d3`.
- PR #198 deployment `04b4465f-c1c9-40c7-9bdb-62f2f8d9f4fc` failed in `next/font/google` while parsing the remote Merriweather response. PR #199 removed that network dependency for Astro Vista; the new build completed successfully.
- Backend deployment: `87228b72-c358-40b7-9ac0-27025600c240`, SUCCESS, active, commit `b34dba7ce5eff89db6628f4a3ff5ed43f713ce40`.
- Health: backend HTTP 200; frontend root HTTP 307 to `/auth/sign-in`.
- Cloud Dev E2E after PR #199 cutover: 2 passed (Hưng Yên multiple trips; HCM to Hưng Yên and Đà Nẵng).
- Local E2E after final test changes: the same 2 approved cases passed.
- Local production build after duplicate row cleanup passed.
- Railway reports the frontend online with no pending work. It also lists two older failed deployments from earlier commits; the active deployment is the successful current SHA.

## Local evidence
- `screenshots/local-approved/mixed-trip-hyn-inbound.png`
- `screenshots/local-approved/mixed-trip-dad-inbound.png`
- `screenshots/local-approved/mixed-trip-hyn-receipt.png`
- `screenshots/local-approved/mixed-trip-dad-receipt.png`
- `screenshots/cloud-dev-approved/mixed-trip-hyn-inbound.png`
- `screenshots/cloud-dev-approved/mixed-trip-dad-inbound.png`
- `screenshots/cloud-dev-approved/mixed-trip-hyn-receipt.png`
- `screenshots/cloud-dev-approved/mixed-trip-dad-receipt.png`

The full E2E spec was not rerun after the user's exclusion instruction. Follow-up local and cloud verification is limited to the two approved scenarios above; no roadside-add situation was opened or tested after that instruction. Local and Cloud captures show only the approved inbound flows.
