# Hub report availability

## Scope

Add a persistent `available_report` Hub flag. Super Admins can switch it in the Hub table; operational report selectors include only active level 1 Hubs with the flag enabled. The additive migration defaults all Hubs to unavailable and enables `HUB-HCM-01` and `HUB-HYN-02` when those records exist.

## Changes

- Backend entity, create/query DTOs, query filter, unit coverage, and migration.
- Frontend Hub table switch and report Hub filter.
- Root DB sync documentation and timeline updated.

## Verification

- Backend `hubs.service.spec.ts`: 10/10 passed.
- Backend Nest build: passed.
- Frontend TypeScript typecheck: passed.
- Frontend production build: passed with `NEXT_PUBLIC_API_URL=https://backend-tms-core-dev.up.railway.app`.
- Backend repository lint reports pre-existing errors across unrelated files; targeted ESLint for changed backend files passed.
- `e2e/120-report-hub-availability.spec.ts`: 1/1 passed against the feature worktree on ports 4002/4003 and the local dev-copy database. The test confirmed the request filters `isActive=true` and `availableReport=true`, and the sole eligible Hub is selected by default.
- A later typecheck attempt encountered a stale generated `.next/dev/types` error in the unrelated reports layout; the earlier feature typecheck passed before starting the local dev server. Cloud Dev verification has not been run. No cloud DB migration or deployment was performed.

## Review status

Initial PRs merged into `dev`:

- Backend: https://github.com/lyquangthai1993/logistics-website-backend/pull/101
- Frontend: https://github.com/lyquangthai1993/logistics-website-frontend/pull/169
- Root: https://github.com/lyquangthai1993/logistics-website/pull/127

The active Hub restriction is a follow-up because the initial frontend PR was merged before this final requirement was confirmed. Frontend follow-up draft: https://github.com/lyquangthai1993/logistics-website-frontend/pull/170. Root pointer follow-up draft: https://github.com/lyquangthai1993/logistics-website/pull/128. No Cloud deployment verification was performed.
