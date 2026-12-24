# Ownership and Integration Boundaries

Status: **Accepted** for Phase 0 (PR [#9](https://github.com/jayeshjadhav5672-spec/Skillduels/pull/9), 2026-12-24, under Shravan's team-lead review responsibility). Backend module paths remain proposed until Prashik and Roshan confirm them in [#10](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/10); contract details remain owned by Prashik (#2), Roshan (#3) and jointly (#4).

This document defines who owns each part of SkillDuels and how cross-owner changes are agreed. Ownership is about accountability for design, implementation and quality; it does not prevent other members from reviewing or proposing changes.

## 1. Ownership matrix

| Area                                                    | Primary owner                                          | Planned location                                                                 | Notes                                                                                          |
| ------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Frontend architecture and application                   | Shravan                                                | `apps/web/`                                                                      | React, TypeScript, Vite, routing, layouts, design system, pages, hooks, services, state.       |
| REST and Socket.IO client integration                   | Shravan                                                | `apps/web/src/services/`, `apps/web/src/hooks/`, `apps/web/src/features/`        | Implements only against approved contracts; coordinates cross-module behavior.                 |
| Application-level testing and deployment                | Shravan (coordinator)                                  | CI, E2E, release configuration, docs                                             | Backend owners provide and maintain backend tests.                                             |
| Authentication and JWT integration approach             | Prashik                                                | `apps/api/src/modules/auth/` (proposed)                                          | Shravan coordinates client token handling and auth UI.                                         |
| User management and player profiles                     | Prashik                                                | `apps/api/src/modules/users/`, `apps/api/src/modules/profiles/` (proposed)       | Includes MongoDB models for users and profiles.                                                |
| Question bank and categories                            | Prashik                                                | `apps/api/src/modules/questions/`, `apps/api/src/modules/categories/` (proposed) | Includes content models and validation.                                                        |
| Admin APIs and content moderation                       | Prashik                                                | `apps/api/src/modules/admin/` (proposed)                                         | Question/category CRUD, moderation state, admin authorization.                                 |
| XP, progression, badges and ranks                       | Prashik                                                | `apps/api/src/modules/progression/` (proposed)                                   | Applies progression exactly once per completed match using the agreed handoff contract.        |
| Global and weekly leaderboards                          | Prashik                                                | `apps/api/src/modules/leaderboards/` (proposed)                                  | Calculates and serves leaderboard data.                                                        |
| Match management and matchmaking                        | Roshan                                                 | `apps/api/src/modules/matchmaking/`, `apps/api/src/modules/matches/` (proposed)  | Queues, match lifecycle, rooms, result persistence.                                            |
| Two-player game engine                                  | Roshan                                                 | `apps/api/src/modules/game-engine/` (proposed)                                   | Question sequencing, countdown timers, answer validation, official scoring, winner resolution. |
| Socket.IO realtime gateway                              | Roshan                                                 | `apps/api/src/realtime/` (proposed)                                              | Handshake auth, event contracts, rooms, acknowledgements, reconnect/resync, error events.      |
| Reconnection and match recovery                         | Roshan                                                 | `apps/api/src/modules/matches/`, `apps/api/src/realtime/` (proposed)             | Grace windows, snapshot resync, abandoned-match handling.                                      |
| Shared backend infrastructure                           | Jointly Prashik and Roshan                             | `apps/api/src/` shared bootstrap/config/db/error modules (to be agreed)          | Neither owner changes shared infrastructure in a way that breaks the other without review.     |
| Shared contracts (REST, Socket.IO, completion payloads) | Backend owner authors; Shravan reviews frontend impact | `docs/api/`, `packages/contracts/` (planned)                                     | Jointly reviewed; see section 4.                                                               |
| GitHub governance, templates, CI, release docs          | Shravan                                                | `.github/`, root configuration, `docs/project-management/`                       | Backend owners add and maintain backend CI gates once backend code exists.                     |

> **Proposed backend paths:** `apps/api/` does not exist yet. The module paths above are proposed boundaries for CODEOWNERS and documentation. Prashik and Roshan must confirm or adjust the backend layout in a backend scaffold PR before code is added; CODEOWNERS will be updated to match.

## 2. Integration boundaries

These boundaries prevent duplicate logic and conflicting sources of truth:

| Data or behavior                                                | Single source of truth                                                  | Consumers                                                                           |
| --------------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| User identity, roles and profile                                | Prashik's user/profile modules                                          | Frontend, Roshan's match engine (via agreed user lookup/contract)                   |
| Categories and questions                                        | Prashik's content modules                                               | Roshan's match engine (question selection/serving via approved interface), admin UI |
| Question timing, accepted answers, official scores, winner/draw | Roshan's match engine                                                   | Frontend (display only), Prashik (progression input)                                |
| Match record and official result                                | Roshan's match result persistence                                       | Prashik (progression), frontend (result and history views)                          |
| XP, badges, ranks and leaderboard positions                     | Prashik's progression/leaderboard modules                               | Frontend, profile views                                                             |
| Client session representation                                   | Prashik's auth contract, consumed by Shravan's session layer            | Frontend routes and authenticated requests                                          |
| Contract definitions                                            | `docs/api/` (approved version) and shared types in `packages/contracts` | All applications                                                                    |

Rules:

- No module reads or writes another owner's collections directly. Cross-module access goes through an agreed interface (service call, domain event, REST/Socket contract or shared read model as approved in the integration contract).
- Roshan does not calculate XP, badges, ranks or leaderboard entries.
- Prashik does not recalculate official match scores or winners.
- The frontend never derives official scores, winners, XP awards or answer deadlines.
- If a needed interface does not exist, coordinate with the owning engineer rather than duplicating the logic.

## 3. Match-completion handoff

When a match completes:

1. Roshan's game engine finalizes the official result and persists it.
2. Roshan publishes the canonical match-completion payload defined in the joint contract.
3. Prashik's progression module validates eligibility and applies XP, badges/ranks and leaderboard updates exactly once per match.
4. The frontend displays the official result from Roshan's completion event and refreshes or receives updated profile and leaderboard data through the approved interface.

The exact mechanism, payload, idempotency and failure recovery rules are **not yet agreed**. Roshan and Prashik own the design in issue [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4) and [`docs/api/match-completion-integration.md`](../api/match-completion-integration.md). Shravan reviews for frontend feasibility.

## 4. Decision rights and change process

- **Within agreed contracts and scope:** the primary owner decides implementation details and requests review through a PR.
- **Cross-boundary changes:** the initiating owner opens or updates an issue (use the contract change template when interfaces are affected) and obtains agreement from the other owner and Shravan before implementation. Record the decision in the issue, contract doc or an ADR.
- **Contract changes:** authored by the owning backend engineer (REST: Prashik; Socket.IO: Roshan; completion handoff: Roshan + Prashik), reviewed by Shravan for frontend impact. Breaking changes require a version bump and coordinated updates.
- **Shared frontend/backend concerns** (auth token storage/refresh, error envelope, user identity shape, clock/deadline semantics, XP refresh behavior): agreed jointly and documented before integration code depends on them.
- **Architecture decisions:** use `docs/architecture/adr/`. ADRs are Proposed until approved; major decisions need all three members' review.
- **Disagreements or blockers:** resolve in the issue thread with a recorded decision; escalate to Shravan for coordination. Do not silently work around another owner's module.

## 5. Review routing

`.github/CODEOWNERS` encodes the intended routing:

- Frontend files: Shravan, with at least one other team member approving before merge (self-approval is not allowed).
- Shared contracts and API docs: Shravan, Prashik and Roshan.
- Prashik's backend modules: Prashik, with genuine review from Roshan or Shravan.
- Roshan's backend modules: Roshan, with genuine review from Prashik or Shravan.
- Shared backend infrastructure: both backend owners.

No member approves or merges their own unreviewed PR. High-impact changes (auth, scoring, match completion, data deletion/moderation, deployment configuration) should receive review from both another backend owner and the team lead when feasible.
