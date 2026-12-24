# System Architecture Overview

Status: **Accepted** for Phase 0 (PR [#9](https://github.com/jayeshjadhav5672-spec/Skillduels/pull/9), 2026-12-24, under Shravan's team-lead review responsibility). Contract details remain subject to owner approval in #2, #3 and #4.

## 1. Purpose and scope

SkillDuels is a competitive learning and quiz battle platform. This document describes the target architecture, component boundaries, data flows and non-functional requirements.

Current repository state (Phase 0):

- `apps/web/` contains only a minimal React + TypeScript + Vite toolchain scaffold.
- `apps/api/`, `packages/contracts/` and all product features are **planned** and not yet implemented.
- REST, Socket.IO and match-completion contracts are **not approved**; see [the contract registry](../api/README.md).

## 2. Architecture principles

1. **Server-authoritative gameplay and progression.** The server owns authentication/authorization, question timing, answer validation, official scoring, winners, match results, XP, badges, ranks and leaderboards. The client renders server state.
2. **Clear module ownership.** Prashik and Roshan own distinct backend modules; Shravan owns the frontend and integration layer. Boundaries are defined in [ownership.md](ownership.md).
3. **Contract-first integration.** Endpoint paths, payloads, event names, errors and auth rules are documented and approved in `docs/api/` before production integration code depends on them. Shared TypeScript types follow approved contracts.
4. **Single source of truth per data item.** No duplicate business logic across frontend and backend or across backend modules.
5. **Modular monolith.** One Express + TypeScript backend with internal modules and one Socket.IO gateway. No microservices, message brokers or separate realtime service unless an approved ADR justifies them.
6. **Reliability by design.** API failures, socket disconnects, duplicate events and reconnects are expected and handled with visible feedback and server resynchronization.
7. **Accessible, responsive, maintainable.** Semantic UI, keyboard operation, clear loading/error states, small typed modules and automated quality gates.

## 3. System context

```text
                       +--------------------------------------+
                       |            Web browser               |
                       |  React + TypeScript + Vite (web)     |
                       |  - Routes, layouts, design system    |
                       |  - REST API client                   |
                       |  - Socket.IO client                  |
                       +-----------+--------------+-----------+
                                   |              |
                     REST / HTTPS  |              |  Socket.IO / WSS
                   (auth, content, |              |  (matchmaking, live match,
                    profile,       |              |   answers, scores, results)
                    leaderboards,  |              |
                    admin)         v              v
+---------------------------------------------------------------------------------+
|                    Express + TypeScript backend (apps/api - planned)             |
|                                                                                 |
|  Prashik's modules                          Roshan's modules                     |
|  ------------------                         ----------------                     |
|  - auth (JWT)                               - realtime gateway (Socket.IO)       |
|  - users & profiles                         - matchmaking                         |
|  - questions & categories                   - match management & rooms            |
|  - admin APIs & moderation                  - two-player game engine              |
|  - XP, progression, badges, ranks           - server-side timers                  |
|  - global & weekly leaderboards             - answer validation & scoring         |
|                                             - official results persistence        |
|                                             - reconnection & snapshot recovery    |
|                                                                                 |
|  Shared backend infrastructure (bootstrap, config, database, error handling)    |
+------------------------------------------+--------------------------------------+
                                           | Mongoose
                                           v
                                  +------------------+
                                  |     MongoDB      |
                                  +------------------+
```

Cross-cutting repository assets:

- `packages/contracts/` (planned): shared DTOs, enums, socket event maps and validation schemas derived from approved contracts.
- `.github/workflows/ci.yml`: format, lint, type-check, tests and production build for `apps/web`; backend jobs are added with the backend scaffold.
- `docs/`: architecture, contracts, backlog, traceability and release documentation.

## 4. Component responsibilities

### 4.1 Web client (`apps/web`, owner: Shravan)

- React 19 + TypeScript + Vite single-page application.
- Routing via React Router; lazy-loaded routes; public, authenticated and admin layouts.
- Server state via TanStack Query; auth/session and socket lifecycle via React Context (see ADR-0003).
- Centralized REST client for all HTTP calls; no direct `fetch` in components.
- Single Socket.IO client integration with typed subscriptions, cleanup and reconnect resync.
- Renders loading, waiting, answering, reconnecting, expired, completed and error states for live matches.
- Never calculates official scores, winners, XP, answer deadlines or leaderboard positions.
- Contains no secrets; only public `VITE_` environment values.

### 4.2 Backend (`apps/api`, owners: Prashik + Roshan)

Backend does not exist yet. It will be a single Express + TypeScript service with MongoDB via Mongoose and Socket.IO for realtime gameplay.

**Prashik's modules:**

- Authentication and JWT lifecycle, registration/login, password hashing, session validation, role enforcement.
- User and player profile management.
- Questions, categories and admin content APIs (creation, editing, moderation/publishing state).
- XP, progression, badges/ranks and leaderboard calculation/serving.

**Roshan's modules:**

- Matchmaking queue and match creation.
- Match rooms and authoritative match lifecycle.
- Question serving/timing, countdown timers, answer validation and official scoring.
- Official match result persistence.
- Reconnection, grace periods, snapshot/resync behavior and abandoned-match handling.
- Socket.IO gateway authentication and event handling.

**Shared backend infrastructure (jointly Prashik and Roshan):** application bootstrap, configuration, database connection, logging, error-handling middleware and health endpoint. Layout and ownership details are confirmed before backend scaffolding merges.

### 4.3 Data (`MongoDB`)

No schema is approved yet. High-level ownership:

- **Prashik:** users, profiles, categories, questions, progression/badges and leaderboard-related data.
- **Roshan:** matches, match participants/answers/results required for the authoritative game engine and match history source.

Each module owns its collections. Cross-owner access must use an agreed interface; direct writes into another owner's collections are not allowed.

### 4.4 Shared contracts (`packages/contracts`, planned)

- TypeScript types/schemas shared across web and API: REST DTOs, error envelopes, enums/roles, Socket.IO event maps and payloads, match-completion payload.
- Derived from approved documents in `docs/api/`; changes follow the contract change process.
- No contract types exist until REST/Socket.IO contracts v0.1 are approved.

## 5. Key data flows

### 5.1 Authentication and REST requests

```text
Browser -> React form/hook -> API client (typed) -> Express route -> auth middleware
        -> module controller/service -> MongoDB
        <- response or standard error envelope <- API client -> query cache/UI state
```

- The JWT transmission format, token lifetime/refresh policy and logout behavior are confirmed by Prashik in [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2).
- Authorization is enforced on the backend for every protected player and admin operation.
- The frontend handles field errors, 401/403, rate limiting, server errors and network failures explicitly.

### 5.2 Realtime two-player match (target behavior)

1. Two authenticated players enter matchmaking through the Socket.IO gateway (Roshan).
2. The server forms a match and emits an authoritative match snapshot.
3. For each question, the server emits the question without the correct answer, plus question index/total and server-authoritative start and deadline timestamps.
4. Players submit answers with contract-defined idempotency; the server validates and acknowledges acceptance, rejection or lateness.
5. The server resolves the question and publishes official score updates and opponent status.
6. On disconnect, the client shows connection status; on reconnect, the client requests/receives the full authoritative snapshot and resumes rendering.
7. At completion, the server publishes the official result (scores, winner or draw).

The client treats any local countdown as a display of server deadlines only. If the displayed timer reaches zero before a server event arrives, the UI shows "time expired, awaiting server" rather than making an official decision.

Exact event names, payloads, acknowledgement semantics and reconnect rules are defined by Roshan in [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3) and [`docs/api/socket-contracts.md`](../api/socket-contracts.md).

### 5.3 Match completion to progression and leaderboard refresh

```text
Roshan: finalize + persist official result
   |
   v
Roshan publishes canonical completion payload  <--- contract #4 (mechanism TBD)
   |
   v
Prashik: validate eligibility -> apply XP/badges/ranks/leaderboards exactly once per match
   |
   v
Frontend: show official result from Roshan; refresh or receive updated profile/leaderboard data
```

- Roshan owns the official result; Prashik owns progression; Shravan owns display and refresh.
- The handoff mechanism, failure/retry behavior and consistency guarantees are owned by Roshan and Prashik in [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4) and [`docs/api/match-completion-integration.md`](../api/match-completion-integration.md).

## 6. Target repository layout

```text
Skillduels/
├─ apps/
│  ├─ web/                       # Current scaffold (Shravan)
│  └─ api/                       # Planned Express + Socket.IO backend (Prashik + Roshan)
├─ packages/
│  └─ contracts/                 # Planned shared TypeScript contracts
├─ docs/
│  ├─ architecture/              # Overview, frontend architecture, ownership, ADRs
│  ├─ api/                       # Contract registry and contract documents
│  └─ project-management/        # Backlog, milestones, traceability, release checklist
├─ .github/                      # Templates, CODEOWNERS, CI workflows
├─ package.json                  # npm workspaces and root checks
└─ CONTRIBUTING.md
```

Proposed backend module layout (to be confirmed by backend owners before scaffolding):

```text
apps/api/src/
├─ modules/
│  ├─ auth/ users/ profiles/ questions/ categories/ admin/     # Prashik
│  │  progression/ leaderboards/
│  ├─ matchmaking/ matches/ game-engine/                       # Roshan
│  └─ (shared infrastructure as agreed)
└─ realtime/                                                   # Roshan
```

## 7. Non-functional requirements

### Responsive design

- Primary targets: desktop, laptop and tablet; mobile-friendly layouts where feasible.
- No horizontal overflow or unusable controls at supported breakpoints.
- Shared breakpoint tokens are defined with the design system (issue #5).

### Accessibility

- Semantic HTML landmarks, headings and native controls.
- Full keyboard operation with visible focus indicators.
- Programmatic labels, instructions and error associations for all forms.
- Sufficient color contrast and non-color-only status cues.
- Accessible notifications for loading, errors and live match changes (live regions used deliberately).
- Reduced-motion support; no keyboard traps in modals.

### Security

- Backend authorization for every protected player/admin API and socket action; admin UI protection is not a security boundary by itself.
- Validation and sanitization at the server boundary; safe React rendering without untrusted HTML.
- No secrets in the repository or browser bundle; only public `VITE_` configuration in the web app.
- No password hashes, correct answers or internal fields in player-facing payloads.
- JWT/token handling, rate limiting, CORS, secure headers and password policy are agreed with Prashik (#2) and implemented server-side.
- Socket authentication and anti-cheat authority are owned by Roshan (#3).

### Reliability

- Every API call can fail; UI provides recoverable error states and never silently drops failures.
- Socket disconnect and reconnect always resynchronize from an authoritative snapshot.
- Duplicate/out-of-order events and duplicate answer submissions are safe.
- Match completion and progression updates are idempotent.
- Bounded retries only for safe/idempotent operations.

### Performance

- Lazy-load routes and split code by feature.
- Avoid redundant API requests through sensible caching/query keys; paginate large lists (leaderboards, history, admin tables, questions).
- Avoid unnecessary re-renders in live match views and high-frequency timer updates.
- Optimize assets and keep bundle size under review.

### Maintainability

- Small typed modules, consistent naming and error handling.
- Automated tests at component, integration and end-to-end levels.
- Contracts and documentation kept synchronized with code.
- CI gates on every PR.

## 8. Pending architecture decisions

| Topic                                                      | Owner                   | Status                                                                                                |
| ---------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------- |
| Monorepo and stack baseline                                | Shravan + all reviewers | Accepted - [ADR-0001](adr/0001-monorepo-and-tech-stack.md); backend layout confirmed in #10           |
| Authoritative match state and reconnect principles         | Roshan + Shravan        | Accepted - [ADR-0002](adr/0002-authoritative-match-state.md); event details finalized by Roshan in #3 |
| Frontend application architecture (router, state, styling) | Shravan                 | Accepted - [ADR-0003](adr/0003-frontend-application-architecture.md)                                  |
| REST API contract v0.1                                     | Prashik                 | In progress - [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2)                      |
| Socket.IO gameplay contract v0.1                           | Roshan                  | In progress - [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3)                      |
| Match completion/progression handoff                       | Roshan + Prashik        | Blocked by #2 and #3 - [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4)             |
| Backend scaffold and module layout                         | Prashik (lead) + Roshan | Ready - [#10](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/10)                          |

See [`docs/project-management/backlog.md`](../project-management/backlog.md) and [`integration-milestones.md`](../project-management/integration-milestones.md) for sequencing.
