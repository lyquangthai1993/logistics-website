# Logistics TMS SDLC/ADLC Workflow

Use this workflow as the delivery backbone for feature work, bug fixes, operational feedback, documentation changes that affect behavior, and changes to AI-assisted automation. It complements the repository's mandatory Git, local/cloud E2E, deployment, database, RBAC, and evidence rules; it does not replace them.

## Work record and source of truth

Every implementation task must have one task record under `feedbacks/`:

- `feedbacks/feedback_MM_DD_task_<id>/TODO.md` for task-scoped work;
- an existing dated `feedbacks/feedback_MM_DD*/TODO.md` when the request already belongs to that batch.

Keep the request, status, scope, acceptance checklist, dependencies, test ideas, and observed evidence together. Preserve existing user-provided content. Use the project's existing `RESOLUTION.md` and `docs/SYSTEM_TIMELINE.md` recording flow at closeout.

Use these status labels when useful:

- `needs-triage`: classification or initial assessment is pending;
- `needs-info`: a scope-changing question needs an answer;
- `ready-for-agent`: scope and acceptance criteria are clear enough to implement;
- `ready-for-human`: a human decision, credential, approval, or external action is required;
- `implemented`: code or documentation change is present;
- `verified`: required checks and evidence passed;
- `blocked`: progress is prevented by a documented external condition;
- `wontfix`: the request was explicitly rejected or is out of scope.

Do not claim `verified`, `completed`, or `ready to merge` until the evidence required by the repository rules is recorded.

## Workflow

### 1. Intake and classify

Identify the target layer (root, backend, frontend, automation, database, or documentation), request source, risk, task ID, and whether the change affects an AI agent or AI-driven workflow.

Apply the appropriate on-ramp:

- direct user request: proceed to clarification and scope;
- feedback/task folder: read its `TODO.md`, attachments, and existing evidence;
- difficult or intermittent defect: use `diagnosing-bugs` to establish a reproduction loop;
- external issue or PR: use `triage` only when the repository's configured tracker and task source support it;
- large or uncertain change: use `grilling`, `domain-modeling`, or `prototype` as appropriate.

At session start, follow the repository's mandatory `npm run repo:status` and `npm run repo:tracking` checks before planning or editing.

### 2. Clarify domain and risk

Read the relevant `docs/DOMAIN_GLOSSARY.md`, ADRs, service guidance, RBAC matrix, report-data workflow, and applicable rules before deciding behavior. Resolve actor, goal, workflow states, permissions, contracts, edge cases, non-goals, data impact, and rollback needs.

For database schema changes, perform the required data-impact analysis and obtain explicit approval before migration work. For UI/report changes, identify the canonical live or snapshot API and the required real-data evidence.

For an AI agent or AI-enabled workflow, also establish why an agent is needed, affected users, allowed decisions/actions, tool and data permissions, human escalation points, failure detection, recovery, evaluation cases, and disable/rollback behavior. Prefer deterministic software when it meets the requirement with less risk.

### 3. Specify and agree

For a bounded change, the task `TODO.md` may serve as the specification when it contains:

- the user problem and desired outcome;
- in-scope and out-of-scope behavior;
- acceptance criteria that are observable;
- affected services, permissions, data/contracts, and test seams;
- dependencies, risks, and evidence expectations.

For multi-step work, use `to-spec` and write the synthesized result into the same feedback task folder. Use `to-tickets` only when vertical slices provide real value; record dependencies in that same `TODO.md`, not in a parallel tracker.

Present unresolved scope-changing decisions and consequential architecture, security, data, or external-integration choices before implementation.

### 4. Plan the implementation and checks

Choose the smallest vertical slice that can be verified end to end. Confirm the actual commands from `package.json` and the relevant submodule. Plan, as applicable:

- backend API, frontend UI, and API/UI guards;
- migrations, data synchronization tables/sequences, rollback and retry behavior;
- local servers on ports 4000 and 4001;
- focused unit/integration checks and impact-based Playwright E2E;
- `scripts/e2e-auditor.mjs` and non-empty visual evidence;
- Railway deployment verification and Cloud Dev E2E;
- timeline/resolution documentation.

Do not invent test commands, use mock production data, bypass RBAC, or treat an HTTP 200 from an old deployment as proof of a new deployment.

### 5. Approval and branch gate

Before implementation, ensure scope, acceptance criteria, dependencies, test seams, and required approvals are settled. Work only on valid feature/fix branches and in the repository that owns the change. Never commit or push directly on `dev` or `master`.

Stop and ask the user when the next action needs credentials, a product/security decision, migration approval, destructive data work, or scope expansion.

### 6. Implement

Use the relevant building-block skill and repository conventions:

- `implement` or `implement-spec` when available and suitable;
- `tdd` for behavior changes where test-first is requested or valuable;
- `nestjs-best-practices`, `nextjs-best-practices`, `prisma-nestjs-patterns`, and `jwt-rbac-auth` for their respective layers;
- `bullmq-redis-patterns` or `n8n-expert` for asynchronous automation;
- `ui-ux`, `pencil-ui-designer`, and `ui-spacing-guard` for UI/design work.

Keep the diff inside the approved scope. Do not edit global closeout records prematurely. Keep secrets, MCP configuration, mock rows, and destructive database operations out of the change.

### 7. Verify and review

Check every acceptance criterion against observed evidence. For implementation work, follow the repository's two-tier gate: local servers and local E2E first, then only after passing, the authorized PR/deployment path and Cloud Dev verification. Run the relevant impact-based tests, audit scripts, and visual evidence checks. Use the correct hub-scoped test account and do not accept empty-table evidence for row-level features.

Run `code-review` against the relevant diff and task record. Keep Standards and Spec findings separate. Record commands, pass/fail results, skipped checks, limitations, and residual risks in `TODO.md`.

For AI changes, report ordinary software tests separately from behavior evaluations, including representative, edge, unauthorized, tool-failure, and regression cases.

### 8. Handoff and closeout

Update the task record with implementation status, changed modules, acceptance results, verification evidence, review findings, and remaining risks. Distinguish `implemented`, `verified`, `reviewed`, `ready to merge`, and `deployed`; use only labels supported by evidence.

When the task is genuinely complete, run the repository's recording flow (`npm run todo:record <feedback-folder>`), update `RESOLUTION.md` and `docs/SYSTEM_TIMELINE.md` as required, and leave all three repositories on the correct feature branch after any authorized merge/deployment workflow. Deployment and ongoing monitoring remain separate from code review unless explicitly requested.

## ADLC overlay

Apply this overlay only when the change affects an AI agent, model/prompt behavior, tool access, autonomous action, or AI-driven n8n workflow:

| ADLC activity | Workflow point | Evidence |
| --- | --- | --- |
| Discover | Intake and clarify | Need, agent suitability, affected users, risks, scope |
| Experiment | Clarify or specify | Prototype and evaluation findings |
| Define contract | Specify and agree | Allowed tools/data/actions, boundaries, escalation, failure behavior |
| Build | Plan and implement | Versioned prompts/configuration, restricted permissions, tests |
| Evaluate | Verify and review | Reproducible evaluations, adversarial cases, regressions, human review |
| Deploy and operate | Authorized handoff | Release approval, version/configuration, monitoring owner, rollback/disable path |

Do not run the full ADLC overlay for ordinary deterministic backend, frontend, or documentation changes.

## Scaled paths

| Change | Minimum path |
| --- | --- |
| Small low-risk bug | Reproduce → clarify expected behavior → fix → focused check → diff review → record evidence |
| Ordinary feature | Clarify → acceptance/spec → test seam → approval → implement/TDD → local and required cloud QA → review → handoff |
| Large or high-risk change | Ordinary path plus domain/ADR work, data/security/contract impact, migration and rollback plan, explicit approvals, real-runtime verification |
| AI agent or AI workflow | Shared path plus ADLC suitability, contract, evaluations, safety review, authorized release, and monitoring |

## Adaptation rules

Use only skills actually available in the current environment. Adapt generic tracker-oriented skills to the local `feedbacks/` task record. Do not duplicate procedures from specialized skills or claim independent review, external actions, deployment, or evidence that did not occur.
