# Task 164: Configure report Hub availability

## Request

Add an `available_report` flag to Hub records, allow Super Admins to switch it on or off in the Hub table, and use the flag to determine which Hubs can be selected in operational reports. Backfill `HUB-HCM-01` and `HUB-HYN-02` as available when those records exist.

## Scope

- Backend Hub entity, API DTOs/filter, and additive database migration.
- Frontend Hub table switch and operational report Hub selector.
- Root database sync documentation and submodule pointers.

## Verification

- [x] Backend focused unit test (10/10) and Nest build.
- [x] Frontend typecheck.
- [x] Root database sync configuration and skill documentation updated; migration remains additive and cloud DBs were not changed.
- [x] Frontend production build.
- [x] Relevant local E2E `e2e/120-report-hub-availability.spec.ts`: 1/1 passed against feature worktrees and local dev-copy DB; verified `isActive=true`, `availableReport=true`, and sole-Hub default.
- [x] Initial backend, frontend, and root PRs merged to `dev`.
- [ ] Active Hub follow-up PRs merged to `dev`.

## PRs

- Backend (merged): https://github.com/lyquangthai1993/logistics-website-backend/pull/101
- Initial frontend (merged): https://github.com/lyquangthai1993/logistics-website-frontend/pull/169
- Initial root (merged): https://github.com/lyquangthai1993/logistics-website/pull/127
- Active Hub frontend follow-up (draft): https://github.com/lyquangthai1993/logistics-website-frontend/pull/170
- Active Hub root pointer follow-up (draft): https://github.com/lyquangthai1993/logistics-website/pull/128
