# SkillDuels

SkillDuels is a competitive learning and quiz battle platform where students challenge each other in real-time, two-player quiz battles. Players choose skill categories, answer timed questions, track live scores, earn XP and badges, climb global and weekly leaderboards, and review their profiles and match history. Administrators manage quiz categories, questions and content moderation.

## Project status

**Phase 0 - Foundation complete** (PR [#9](https://github.com/jayeshjadhav5672-spec/Skillduels/pull/9), merged 2026-12-24 under Shravan's team-lead review responsibility). The repository contains architecture and contract governance, project-management documentation, GitHub workflow configuration, CI quality gates and an npm-workspaces TypeScript foundation.

**Phase 1 is in progress:**

- **UI-ARCH-001 (in review):** the "Duel Ledger" design system, 17 accessible primitives (all 15 required components plus IconButton and Alert), responsive application shell with sidebar/drawer navigation, lazy routes, living component reference (`/design`), presentational gameplay components and duel visual states. This implements [#5](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/5) and the shell/routing foundation of [#6](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/6).
- **FE-002 / #6 routing, layouts and access guards (in review, PR [#18](https://github.com/jayeshjadhav5672-spec/Skillduels/pull/18)):** Public / Authenticated / Admin layouts, authentication and admin guards, safe return-path handling, injectable session boundary for #7, accessible route states and login/admin placeholders.
- **Arena game experience (in review, stacked on PR #18):** turns the public frontend into an interactive duel lobby — a playable hero duel, a local 5-round **Practice Arena** (`/play`) with timer, rival Nova, explanations, result review and rematch, plus a game-style Arena Ladder preview (`/leaderboard`) and invite-focused navigation. All practice scoring/timing is a clearly labelled local browser demo.
- Backend foundation: backend scaffold/shared infrastructure ([#10](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/10), Prashik lead with Roshan review) is ready; auth APIs ([#11](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/11)) follow the REST contract.
- Contracts: REST API v0.1 ([#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2), Prashik) and Socket.IO gameplay v0.1 ([#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3), Roshan) remain unapproved drafts; match-completion handoff ([#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4)) depends on both.
- No product backend flows, live authentication, Socket.IO client or real gameplay are implemented yet; the public arena lobby, practice duel and preview ladder run locally in the browser with clearly labelled sample data.
- Phase 0 task: [#1](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/1) (completed via PR #9)
- Backlog and next tasks: [`docs/project-management/backlog.md`](docs/project-management/backlog.md)
- Integration milestones: [`docs/project-management/integration-milestones.md`](docs/project-management/integration-milestones.md)
- REST and Socket.IO contracts are **not yet agreed** - see [`docs/api/README.md`](docs/api/README.md).

## Team and ownership

| Member                       | GitHub                                                             | Ownership                                                                                                                                                                                                                                |
| ---------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shravan (Team Lead)          | [@jayeshjadhav5672-spec](https://github.com/jayeshjadhav5672-spec) | Frontend architecture and implementation, system architecture coordination, UI/UX consistency, REST and Socket.IO client integration, GitHub governance, task assignment, PR reviews, integration testing, deployment and documentation. |
| Prashik (Backend Engineer 1) | [@prashikahire7-byte](https://github.com/prashikahire7-byte)       | Authentication, user management, player profiles, MongoDB user/content models, question bank, categories, admin APIs, XP and progression, badges, leaderboards.                                                                          |
| Roshan (Backend Engineer 2)  | [@roshanthorat2208-hash](https://github.com/roshanthorat2208-hash) | Match management, two-player game engine, Socket.IO, match rooms, countdown timers, answer validation, official scoring, match results, reconnection and recovery.                                                                       |

Detailed boundaries, review routing and integration handoffs are defined in [`docs/architecture/ownership.md`](docs/architecture/ownership.md).

## Target architecture

```text
React + TypeScript web client (apps/web - Shravan)
        |  REST (JSON over HTTPS)                 |  Socket.IO (WSS)
        v                                         v
Express + TypeScript backend (apps/api)
  - Prashik's modules: auth, users/profiles,     - Roshan's modules: matchmaking, matches,
    questions, categories, admin, progression,     game engine, rooms, timers, scoring,
    badges, leaderboards                           results, reconnection
        |                                         |
        +---------------- MongoDB ---------------+
                  (Mongoose models per module owner)

Shared TypeScript contracts (packages/contracts - planned, jointly reviewed)
```

The backend is a modular monolith. No microservices are planned. See [`docs/architecture/overview.md`](docs/architecture/overview.md) for data flows, integration boundaries and architecture decisions.

## Repository layout

```text
Skillduels/
├─ apps/
│  └─ web/                  # React + TypeScript + Vite frontend (arena lobby, practice duel, ladder preview, /design)
│                             # apps/api (Express backend, Socket.IO) is planned; not scaffolded yet
├─ packages/                # Shared TypeScript contracts (planned; not created yet)
├─ docs/
│  ├─ architecture/         # System/frontend architecture, ownership, ADRs
│  ├─ api/                  # REST, Socket.IO and integration contract status
│  └─ project-management/   # Backlog, milestones, traceability, release checklist
├─ .github/                 # Issue/PR templates, CODEOWNERS, CI workflow
├─ package.json             # npm workspaces root and quality-gate scripts
└─ README.md
```

The implemented frontend structure inside `apps/web/src/` is documented in [`docs/architecture/frontend-architecture.md`](docs/architecture/frontend-architecture.md), and the design language in [`docs/architecture/design-system.md`](docs/architecture/design-system.md).

## Prerequisites

- Node.js 24.x (see `.nvmrc`) and npm 11.x
- Git
- MongoDB (only required later when the backend is scaffolded)

## Getting started

```bash
git clone https://github.com/jayeshjadhav5672-spec/Skillduels.git
cd Skillduels
npm ci
npm run dev:web
```

The Vite development server prints the local URL. From there:

- `/` — interactive arena lobby with a playable preview duel.
- `/play` — local 5-round Practice Arena against Nova (no account needed).
- `/leaderboard` — game-style preview ladder with clearly labelled sample standings.
- `/design` — living design-system reference.

Real accounts, live opponents, Socket.IO and XP remain pending approved contracts and issues #7/#8/#11/#12.

## Development commands

Run commands from the repository root.

| Command                | Purpose                                                        |
| ---------------------- | -------------------------------------------------------------- |
| `npm run dev:web`      | Start the Vite development server for `apps/web`               |
| `npm run format`       | Format all supported files with Prettier                       |
| `npm run format:check` | Verify formatting without writing changes                      |
| `npm run lint`         | Run ESLint (type-aware, zero warnings allowed)                 |
| `npm run typecheck`    | Run TypeScript project-reference type-checking                 |
| `npm run test`         | Run Vitest unit/component tests once                           |
| `npm run build`        | Type-check and produce the production build in `apps/web/dist` |
| `npm run check`        | Run format check, lint, type-check, tests and production build |

Workspace-specific commands can be run with `npm run <script> --workspace @skillduels/web` (for example, `npm run test:watch --workspace @skillduels/web`).

## Environment setup

No runtime environment variables are required in Phase 0. As integration begins:

- Frontend configuration uses only public `VITE_`-prefixed variables (expected: API base URL and Socket.IO URL, names confirmed with backend contracts).
- Secrets, database connection strings, JWT signing keys and admin credentials must never be placed in frontend code, `VITE_` variables or committed `.env` files.
- Commit a `.env.example` whenever a new required variable is introduced and document it in the relevant contract or architecture doc.

## Documentation

- [Documentation index](docs/README.md)
- [Contributing guide](CONTRIBUTING.md)
- [System architecture](docs/architecture/overview.md)
- [Frontend architecture](docs/architecture/frontend-architecture.md)
- [Design system](docs/architecture/design-system.md)
- [Ownership and boundaries](docs/architecture/ownership.md)
- [Architecture decision records](docs/architecture/adr/README.md)
- [API and Socket.IO contract registry](docs/api/README.md)
- [Backlog](docs/project-management/backlog.md)
- [Integration milestones](docs/project-management/integration-milestones.md)
- [Requirements traceability](docs/project-management/requirements-traceability.md)
- [Release checklist](docs/project-management/release-checklist.md)
- [GitHub workflow setup](docs/project-management/github-workflow-setup.md)

## Contribution workflow

1. Pick a refined GitHub issue with a clear owner, scope, dependencies, acceptance criteria and testing requirements.
2. Create a branch using `feature/<issue-id>-short-description`, `fix/...`, `chore/...`, `docs/...` or `test/...`.
3. Use Conventional Commits and open a pull request linked to the issue.
4. Pass all CI quality gates and request review from a team member other than the author.
5. Merge only after approval, green checks and resolved conversations.

Direct pushes to `main`, self-approval and unreviewed merges are not allowed. Full rules and coding standards are in [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Roadmap

| Phase | Focus                        | Milestone                         |
| ----- | ---------------------------- | --------------------------------- |
| 0     | Foundation                   | M0 - Phase 0: Foundation          |
| 1     | Frontend foundation and auth | M1 - Phase 1: Frontend Foundation |
| 2     | Core application             | M2 - Phase 2: Core Application    |
| 3     | Real-time gameplay           | M3 - Phase 3: Realtime Gameplay   |
| 4     | Quality and verification     | M4 - Phase 4: Quality             |
| 5     | Release                      | M5 - Phase 5: Release             |

Must-priority SRS requirements are completed before optional gamification enhancements. Exit criteria for each phase are in [`docs/project-management/integration-milestones.md`](docs/project-management/integration-milestones.md).
