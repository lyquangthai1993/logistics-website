---
name: release-dev-master-e2e
description: Use when the user asks to commit and ship a Logistics TMS change through feature branches, Dev PR merge, Railway Cloud Dev E2E, and a separate unmerged master promotion PR.
metadata:
  short-description: Release to Dev, verify, prepare master PR
---

# Release to Dev and Prepare Master PR

Use this workflow for an explicitly requested Logistics TMS release that should merge to `dev`, pass Cloud Dev verification, and be prepared for a separate `master` promotion PR that stays unmerged unless the user explicitly requests otherwise.

## Authorization and scope

- Treat the user's current request as authorization only for the named repositories, branches, PRs, merges, tests, and deployment verification.
- Never push directly to `dev` or `master`; never force-push; do not merge the master promotion PR by default.
- Preserve unrelated working tree changes. Stage exact paths only.
- The project has independent root, `backend/`, and `frontend/` Git repositories. Commit inside each affected repository.
- Do not send Telegram, email, or other external messages unless explicitly requested.

## Establish the task

1. Read the workspace `AGENTS.md` and current task workflow rules. Run `npm run repo:status` and `npm run repo:tracking`, then `npm run repo:resume` when required.
2. Identify each affected repository and its active feature branch. Fetch the relevant remotes and inspect open PRs before creating new ones.
3. Preserve dirty unrelated work. For root-only documentation or skill changes alongside existing unrelated root changes, use an isolated feature worktree based on current `origin/dev` and attach it to the chat.
4. Read `.env.railway` before any Railway operation. Never print or commit secret values.

## Local quality gate

1. Start both local services with `npm run dev:ensure` and verify them with `node scripts/ensure-local-servers.mjs status` (ports 4000 and 4001).
2. Run the E2E spec(s) that cover the changed behavior against local real services and database. Do not mock network or business data.
3. Run `node scripts/e2e-auditor.mjs <spec>` for each E2E spec. Require at least 40/50 and zero Auto-FAIL findings.
4. Run the affected build or typecheck gates. If any required gate fails, diagnose and fix it before pushing.
5. Capture screenshots from the real app state when the task changes or verifies UI. Store them under the task's approved feedback/evidence folder and verify the file is non-empty.

## Commit and Dev PRs

1. Stage and inspect only reviewed task files in each affected repository; check staged diffs for secrets and unrelated paths.
2. Commit with Conventional Commits and the task identifier. Push feature branches with `GIT_TERMINAL_PROMPT=0`; never push protected branches.
3. Create one PR per affected repository, targeting `dev`, with Summary, Changes, Testing, and Notes. Include local E2E and auditor results.
4. Wait for required GitHub checks. Merge each Dev PR only when the user explicitly authorized merge and the required checks pass. Do not bypass checks or force a merge.
5. Fetch `origin/dev` and verify the merged commit. Return the working tree to the feature branch without changing unrelated branches or files.

## Railway and Cloud Dev verification

1. Use the configured Railway Dev project and environment only. Verify the backend and frontend deployments independently.
2. Require all of the following before Cloud E2E: latest deployment commit equals the merged `origin/dev` commit for that service; latest deployment status is `SUCCESS`; the active deployment ID equals the latest deployment ID; and the canonical Dev health endpoint returns HTTP 200. A health response by itself does not prove cutover.
3. Use bounded checks (`curl.exe -m 15 -i` or an equivalent timeout). Poll no more than five times with 15–20 second intervals per cycle, then report the concrete deployment blocker and stop Cloud testing.
4. Run the same impact-selected E2E spec(s) against the canonical Cloud Dev frontend and backend domains. Use real Cloud Dev data and keep test records identifiable. Capture genuine non-empty screenshots when the UI is part of the scenario.
5. For report or KPI values, first trace the page's canonical API and whether it uses a live query or snapshot. For warehouse order snapshots, use the repository's report workflow and report `calculatedAt`; do not substitute a different sync endpoint for a scheduled snapshot.
6. If Cloud E2E fails, classify the failure and make a concrete correction. Before any retry after a code change, verify the new commit is deployed, successful, and active. Stop after three correction cycles.

## Prepare a master promotion PR

When the user asks to prepare a master PR:

1. Keep the Dev PR unchanged. Fetch `origin/master` and create a separate promotion branch from its latest commit in each affected repository.
2. Cherry-pick only the task-specific commits or patches. Never retarget a Dev-based feature branch to `master` or carry unrelated Dev history.
3. Review the promotion branch's changed-file list and diff against `master`; every file must be necessary for this task.
4. For the root repository, update submodule pointers only to their corresponding master promotion commits. Leave unrelated root documentation, dirty work, and other submodule changes out.
5. Open a **draft** PR targeting `master` with clear test evidence and promotion context. Leave it open and unmerged unless the user separately and explicitly authorizes a master merge.

## Closeout

Report feature branch names and commits, Dev PR links and merge states, Railway deployment commit/status/cutover/health, Cloud E2E and auditor results, master draft PR links, and evidence paths. Clearly identify unfinished gates. Do not claim Dev or master is fixed until the corresponding live verification or merge has happened.
