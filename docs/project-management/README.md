# Project Management Documentation Index

This directory holds SkillDuels delivery, coordination and acceptance documentation. Active work remains tracked in GitHub Issues and Pull Requests; the documents here provide the verified snapshot and governance rules.

Snapshot date: **2026-12-25** (coordination task SHRAVAN-COORD-002 / Issue [#16](https://github.com/jayeshjadhav5672-spec/SkillDuels/issues/16)).

> `main` is still at the Phase 0 foundation (`3d9e26f`). PR [#13](https://github.com/jayeshjadhav5672-spec/SkillDuels/pull/13) (UI-ARCH-001) updates `backlog.md` and other docs when merged; until then the coordination documents below are the current live snapshot.

## Current coordination pack (2026-12-25)

- [Milestone tracker](milestone-tracker.md) — M0–M5 status, verified PR/issue gates, critical path.
- [Cross-team dependency matrix](dependency-matrix.md) — dependency graph, cross-contract alignment (REST #2 ↔ Socket.IO #3 ↔ completion #4), gated frontend integration sequence.
- [Integration readiness checklist](integration-readiness-checklist.md) — gate-by-gate readiness for PR #13, REST #2, backend #10/#11, realtime #3/#4 and mid-point demo.
- [SRS acceptance matrix](srs-acceptance-matrix.md) — FR-01..FR-10 tracking against SRS v1.2 and mid-point demonstration (FR-01, FR-03, FR-04, FR-05).
- [Risk and blocker register](risk-register.md) — active blockers, owners, severities, mitigations.
- [Weekly team progress report](weekly-progress-report.md) — week ending 2026-12-25 status, metrics, next-week plan.

## Existing planning and governance documents

- [Backlog](backlog.md) — task register and future frontend backlog (UI-ARCH-001 status updates land with PR #13).
- [Integration milestones](integration-milestones.md) — milestone definitions and exit criteria (baseline).
- [Requirements traceability](requirements-traceability.md) — provisional requirement IDs from the project brief; reconcile with SRS v1.2 when attached.
- [Release checklist](release-checklist.md) — M5 production readiness checklist.
- [GitHub workflow setup and board runbook](github-workflow-setup.md) — labels, milestones, branch protection and Projects v2 board setup (board still requires `gh auth refresh -s project`).

## Architecture and contracts

- [System architecture](../architecture/overview.md)
- [Frontend architecture](../architecture/frontend-architecture.md)
- Design system — delivered on [PR #13](https://github.com/jayeshjadhav5672-spec/Skillduels/pull/13) branch; it will live at `docs/architecture/design-system.md` once merged.
- [Ownership and boundaries](../architecture/ownership.md)
- [API and Socket.IO contract registry](../api/README.md)

## Maintenance rules

- Update the coordination pack after each merged PR or contract approval, and at least weekly in the [weekly progress report](weekly-progress-report.md).
- Mark items complete only with verified evidence (merged PR, approved contract, executed tests/demo); never mark work complete based on an open PR or draft.
- Keep ownership boundaries: Prashik owns auth/users/content/admin/progression/leaderboards; Roshan owns realtime/match engine/results; Shravan owns frontend/integration/governance.
