---
name: logistics-sdlc
description: "Route Logistics TMS software changes through the repository's SDLC/ADLC workflow, including feedback TODO records, approval gates, local/cloud quality gates, and evidence-based handoff. Use for features, bug fixes, operational feedback, and AI-agent or automation changes."
---

# Logistics TMS SDLC/ADLC

Use [`docs/sdlc-workflow.md`](../../../docs/sdlc-workflow.md) as the source of truth for the process. This skill is a router: detailed implementation, testing, Git, deployment, database, RBAC, and UI procedures remain in the existing project skills and rules.

1. Identify the target repository/layer, request source, task or feedback folder, risk, and whether the change affects an AI agent or AI-driven workflow.
2. Run the mandatory repository status and tracking checks, then read the relevant `TODO.md`, domain glossary, ADRs, rules, and service guidance.
3. Clarify scope, acceptance criteria, dependencies, data/security/permission impact, and the highest practical test seam. Use `grilling`, `domain-modeling`, `prototype`, or `diagnosing-bugs` when applicable.
4. For multi-step work, use `to-spec` and `to-tickets` as drafting aids, but write the result into the owning `feedbacks/.../TODO.md`; do not create a parallel tracker.
5. Apply the approval gate before implementation for consequential decisions. For AI changes, add the ADLC contract, evaluation, safety, monitoring, and rollback checks.
6. Implement with the relevant existing skill (`tdd`, NestJS/Next.js/Prisma/RBAC/UI/queue skills) and keep the diff within the approved scope.
7. Verify acceptance criteria with real project checks: local-first E2E, required Cloud Dev verification, audit scripts, and non-empty visual evidence where applicable. Use `code-review` for Standards and Spec review.
8. Update the task record with exact evidence and close out through `npm run todo:record`, `RESOLUTION.md`, and `docs/SYSTEM_TIMELINE.md` when the repository's completion rules require it.

Do not copy upstream tracker assumptions into this project. Do not claim checks, independent review, deployment, or external actions that were not performed.
