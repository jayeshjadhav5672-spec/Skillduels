# SkillDuels Documentation

This directory is the engineering source of truth for SkillDuels architecture, integration contracts and delivery planning.

## Architecture

- [System overview](architecture/overview.md) - components, ownership boundaries, data flows, non-functional requirements.
- [Frontend architecture](architecture/frontend-architecture.md) - implemented structure, routing, state, API/socket integration, styling, accessibility and testing.
- [Route guards, layouts and session interface](architecture/route-guards-and-session.md) - route map, Public/Authenticated/Admin layouts, access guards, return-path security and #7 session adapter boundary.
- [Design system — "The Duel Ledger"](architecture/design-system.md) - design philosophy, color/contrast, typography, spacing, component conventions, gameplay UI specs and extension guide.
- [Ownership and integration boundaries](architecture/ownership.md) - who owns what, review routing and decision rights.
- [Architecture decision records](architecture/adr/README.md) - proposed and accepted decisions.

## API and real-time contracts

- [Contract registry and governance](api/README.md)
- [REST API contract status](api/rest-contracts.md) - **Draft, awaiting Prashik (#2).**
- [Socket.IO contract status](api/socket-contracts.md) - **Draft, awaiting Roshan (#3).**
- [Match-completion and progression integration](api/match-completion-integration.md) - **Draft, awaiting Roshan and Prashik (#4).**

No production endpoint or socket event is approved yet. Do not implement integration against draft placeholders.

## Project management

- [Backlog](project-management/backlog.md)
- [Integration milestones](project-management/integration-milestones.md)
- [Requirements traceability](project-management/requirements-traceability.md)
- [Release checklist](project-management/release-checklist.md)
- [GitHub workflow setup and board runbook](project-management/github-workflow-setup.md)

## Documentation rules

- Use **Proposed/Draft** status until the required owners approve a design or contract.
- Record who owns, reviews and must sign off on each contract.
- Keep documents synchronized with actual implementation; do not describe planned work as complete.
- Update the relevant ADR or contract before changing shared interfaces.
