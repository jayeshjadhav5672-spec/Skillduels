# ADR-0001: Monorepo and Technology Stack

- Status: Accepted (2026-12-24, Phase 0 PR #9)
- Date: 2026-12-24
- Deciders: Shravan (@jayeshjadhav5672-spec), Prashik (@prashikahire7-byte), Roshan (@roshanthorat2208-hash)
- Related issues: [#1](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/1)

## Context

SkillDuels is built by a three-member team using the agreed MERN stack with TypeScript. Frontend, backend and shared API/socket contracts must stay synchronized, CI must run consistently, and cross-module changes must be easy to review without introducing infrastructure overhead. The repository started empty and needs a structure that keeps ownership boundaries clear.

## Decision

Use a single npm-workspaces TypeScript monorepo:

```text
apps/web/             React 19 + TypeScript + Vite frontend (Shravan)
apps/api/             Node.js + Express + TypeScript + MongoDB/Mongoose + Socket.IO + JWT (planned; Prashik + Roshan)
packages/contracts/   Shared TypeScript types/schemas for approved contracts (planned; jointly reviewed)
docs/                 Architecture, contracts and project management
.github/              Templates, CODEOWNERS, CI
```

- **Package manager:** npm workspaces (lockfile at repository root). No additional monorepo orchestrator (Nx, Turborepo, pnpm) for the current project size.
- **Runtime baseline:** Node.js 24.x (`.nvmrc`) and npm 11.x, declared in root `engines`.
- **Frontend:** React + TypeScript + Vite. Detailed architecture is in [ADR-0003](0003-frontend-application-architecture.md).
- **Backend:** Node.js + Express.js + TypeScript + MongoDB with Mongoose + Socket.IO + JWT, as a modular monolith. Exact scaffold, scripts and module layout are owned by Prashik and Roshan and will be confirmed before backend code merges.
- **Shared contracts:** `packages/contracts` is created only when the first approved contracts (REST v0.1 / Socket.IO v0.1) define types worth sharing. Shared types follow `docs/api/`, not the reverse.
- **Quality gates:** root scripts (`format:check`, `lint`, `typecheck`, `test`, `build`, `check`) and GitHub Actions. Backend jobs are added alongside the backend scaffold.
- **Current scaffold scope:** Phase 0 includes only the minimal `apps/web` toolchain scaffold (React, Vite, TypeScript strict, ESLint, Prettier, Vitest + React Testing Library, one smoke test). Feature libraries are added in their issues.

## Consequences

### Positive

- One clone, one lockfile and one PR workflow for the whole team.
- Shared contract changes and their frontend/backend consumers can be reviewed together.
- Root-level CI and documentation are simple to discover and maintain.
- npm workspaces require no extra tooling beyond Node/npm.

### Negative / risks

- CI at root can become slower as backend tests are added; jobs will be split per workspace.
- npm hoisting can create resolution issues (for example, test-environment packages must be hoisted for Vitest); `npm ci` from the root lockfile is the canonical install and verified in CI.
- A monorepo does not itself enforce ownership; CODEOWNERS, branch protection and documented boundaries are required.

### Follow-ups

- Backend owners confirm `apps/api` structure and CI scripts in their scaffold PR.
- Create `packages/contracts` with the first approved contract change; add a root script/CI job for its checks.
- Pin GitHub Actions to commit SHAs and review dependency updates regularly.

## Alternatives considered

- **Multiple repositories:** rejected for a three-person team because contract drift and cross-repo PR coordination add overhead with little benefit.
- **Nx / Turborepo / pnpm:** rejected as unnecessary tooling for two applications and one small shared package; can be revisited if build times or workspace count grow.
- **JavaScript instead of TypeScript backend:** rejected because shared typed contracts are a core integration strategy.

## Approval

Accepted in Phase 0 via PR #9 under Shravan's team-lead review responsibility. Backend scaffold layout and package/tooling choices inside `apps/api` are confirmed by Prashik and Roshan through issue #10; `packages/contracts` is created with the first approved contract change. Backend owners may still raise a follow-up ADR if implementation requires a material deviation.
