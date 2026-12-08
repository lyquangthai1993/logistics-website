# Feedback: Roadside modal UI polish

## Release status
- **UI PR:** [#196](https://github.com/lyquangthai1993/logistics-website-frontend/pull/196) merged to `dev` at `36e609971c65e1e12a67053450dfcddddbf64fc8`.
- **E2E PR:** [#197](https://github.com/lyquangthai1993/logistics-website-frontend/pull/197) merged to `dev` at `ed52578216448c316b888e333dc3c17f9c6eb3fa`.
- **Scope:** Polish the roadside cargo modal and create inter-hub source rows through the “Mới hoàn toàn” UI.

## Completed locally
- [x] Separate the append form visually from the inbound trip dialog.
- [x] Reduce primary table columns and move optional cargo details into the expandable row.
- [x] Group trip context, route guidance, list title, and add-row action.
- [x] Update E2E selectors and capture local screenshots.
- [x] Create source rows through “Mới hoàn toàn” in the selected E2E scenarios.
- [x] Local selected E2E: 2 passed (multiple Hưng Yên trips; one HCM trip to Hưng Yên and Đà Nẵng).
- [x] TypeScript typecheck and E2E Code Auditor (50/50, 226 assertions) passed.
- [x] Exclude the Hưng Yên roadside-add situation shown in the latest user screenshot from follow-up execution.

## Pending
- [x] Railway frontend deployment for `ed52578216448c316b888e333dc3c17f9c6eb3fa` reached SUCCESS and cut over.
- [x] Reran only the two approved Cloud Dev E2E scenarios against the new deployment.
- [x] Record final deployment and test evidence.

## Dev verification
- Frontend deployment: `4db8f0f2-0ba1-4b7d-8413-bdc65a38cc71`, SUCCESS, active, commit `ed52578216448c316b888e333dc3c17f9c6eb3fa`.
- Backend deployment: `87228b72-c358-40b7-9ac0-27025600c240`, SUCCESS, active, commit `b34dba7ce5eff89db6628f4a3ff5ed43f713ce40`.
- Health: backend HTTP 200; frontend root HTTP 307 to `/auth/sign-in`.
- Cloud Dev E2E after cutover: 2 passed (Hưng Yên multiple trips; HCM to Hưng Yên and Đà Nẵng).
- Local E2E after final test changes: the same 2 approved cases passed.
- Railway reports the frontend online with no pending work. It also lists two older failed deployments from earlier commits; the active deployment is the successful current SHA.

## Local evidence
- `screenshots/local-modal-form.png`
- `screenshots/local-modal-expanded-details.png`
- `screenshots/local-approved/mixed-trip-hyn-inbound.png`
- `screenshots/local-approved/mixed-trip-dad-inbound.png`
- `screenshots/local-approved/mixed-trip-hyn-receipt.png`
- `screenshots/local-approved/mixed-trip-dad-receipt.png`
- `screenshots/cloud-dev-approved/mixed-trip-hyn-inbound.png`
- `screenshots/cloud-dev-approved/mixed-trip-dad-inbound.png`
- `screenshots/cloud-dev-approved/mixed-trip-hyn-receipt.png`
- `screenshots/cloud-dev-approved/mixed-trip-dad-receipt.png`

The full E2E spec was not rerun after the user's exclusion instruction. Follow-up local and cloud verification is limited to the two approved scenarios above; no roadside-add situation was tested after that instruction.
