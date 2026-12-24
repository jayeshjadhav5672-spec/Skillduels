# Contributing to SkillDuels

This guide defines how the SkillDuels team plans, builds, reviews and merges work. It applies to Shravan, Prashik and Roshan equally.

## 1. Ground rules

- Respect module ownership in [`docs/architecture/ownership.md`](docs/architecture/ownership.md). Do not modify another member's primary modules without prior agreement recorded in the issue or a contract.
- Never push directly to `main`. Use a branch and pull request, except for the one-time empty bootstrap commit that created the branch on an empty repository.
- Never approve or merge your own unreviewed pull request. Every PR requires an approving review from another team member.
- Do not claim work is created, approved or merged unless the GitHub operation actually succeeded.
- Keep documentation synchronized with implementation and contracts.
- Never commit secrets, credentials, tokens, `.env` files or real user data.

## 2. Branch naming

Branch from up-to-date `main`:

```text
feature/<issue-id>-short-description
fix/<issue-id>-short-description
chore/<issue-id>-short-description
docs/<issue-id>-short-description
test/<issue-id>-short-description
```

Rules:

- Use the GitHub issue number, for example `feat` work on issue #5 uses `feature/5-design-system`.
- Use lowercase kebab-case descriptions.
- One branch addresses one issue; split unrelated work.
- Rebase or merge `main` into the branch to resolve conflicts; never force-push shared branches without coordinating.
- Delete the branch after merge.

## 3. Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<scope>): <short imperative summary>
```

Examples:

```text
feat(web): create dashboard layout
feat(web): implement player profile
feat(integration): connect authentication APIs
feat(realtime): integrate Socket.IO client
fix(web): resolve leaderboard rendering issue
test(web): add authentication component tests
docs(api): update frontend integration contracts
```

- **Types:** `feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `ci`, `build`, `perf`.
- **Scopes:** `web`, `api`, `auth`, `profiles`, `content`, `admin`, `progression`, `realtime`, `contracts`, `integration`, `ci`, `docs`.
- Keep commits focused and buildable. Write in the imperative mood.
- Mark breaking changes with `!` and explain them in the footer.
- Never rewrite or fabricate another member's commit history.

## 4. Pull request requirements

Every PR must use `.github/pull_request_template.md` and include:

1. Linked issue (`Closes #N` only when the issue is fully satisfied).
2. Purpose of the change.
3. Implementation summary.
4. Files modified.
5. Testing evidence with actual commands and results.
6. Screenshots or recordings for UI modifications.
7. API or Socket.IO contract changes (or explicit "none").
8. Integration dependencies on Prashik or Roshan.
9. Known issues and follow-ups.
10. Confirmation that ownership boundaries were respected.

Additional rules:

- Open a draft PR for work in progress; mark ready only when local checks pass.
- Keep PRs small and reviewable. Split refactors from behavior changes.
- CI checks (`Web quality gates` and any future backend jobs) must pass.
- At least one team member other than the author must approve. Authors must not approve or merge their own PRs.
- Backend PRs require genuine review by another team member; high-impact or cross-module changes should receive additional review from both backend owners and the team lead when feasible.
- Resolve all review conversations before merging.
- Do not weaken tests, lint rules, type checks or CI gates to make a PR pass.

## 5. Code review expectations

Reviewers check:

- Correctness against the linked issue and acceptance criteria.
- Ownership boundaries and contract compliance.
- Security: authorization server-side, input validation, no secrets, no correct-answer leakage, safe rendering.
- Reliability: loading, error, empty and reconnection states; idempotency where needed.
- Accessibility and responsiveness for UI changes.
- Test quality and coverage of the new behavior.
- Maintainability: small modules, clear names, no duplicated business logic.

Review comments should be specific and actionable. Authors respond to every comment or resolve it with an explanation.

## 6. GitHub workflow and board

The delivery board columns are:

| Column      | Meaning                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------- |
| BACKLOG     | Captured, not yet refined or not yet ready to start.                                     |
| READY       | Owner, scope, dependencies, acceptance criteria and tests are defined; no open blockers. |
| IN PROGRESS | Actively being implemented on a branch.                                                  |
| IN REVIEW   | PR open, CI running or reviewer feedback being addressed.                                |
| BLOCKED     | Cannot progress due to a dependency or decision; blocker recorded in the issue.          |
| DONE        | Acceptance criteria and required tests verified, PR approved and merged, issue closed.   |

Every development task must record:

- **Owner** (one accountable member; co-ownership only for explicit joint contracts).
- **Description** and **scope** (including out of scope).
- **Dependencies** (issues, contracts, decisions).
- **Acceptance criteria** (verifiable).
- **Testing requirements** (automated and manual evidence).

Use labels from the repository taxonomy (`type:*`, `area:*`, `priority:*`, `status: blocked`) and the relevant phase milestone. See [`docs/project-management/backlog.md`](docs/project-management/backlog.md) and [`docs/project-management/github-workflow-setup.md`](docs/project-management/github-workflow-setup.md).

## 7. Coding standards

### 7.1 General

- TypeScript strict mode is required. Avoid `any`; prefer `unknown` with explicit narrowing. Use shared contract types instead of re-declaring DTOs.
- Keep functions, components and modules small and focused on one responsibility.
- Handle errors explicitly. Never silently ignore API, socket or persistence failures.
- Do not add dependencies without a clear need and compatibility check. Respect the existing stack.
- No client-side shortcuts that bypass server authorization or authoritative logic.
- Use ISO 8601 UTC timestamps in contracts; format for users in the presentation layer.
- Add or update tests and documentation in the same PR as the behavior change.

### 7.2 Frontend (`apps/web`, owner: Shravan)

Target structure and detailed patterns are in [`docs/architecture/frontend-architecture.md`](docs/architecture/frontend-architecture.md).

- React function components with typed props; no class components. Keep components focused on rendering and interaction; move data/socket logic into hooks and services.
- Routing uses React Router (ADR-0003). Server state uses TanStack Query; auth/session and socket lifecycle use React Context; no Redux/Zustand without an approved ADR.
- Styling uses CSS Modules plus design tokens (ADR-0003). Do not introduce ad-hoc colors, spacing or one-off button/input styles when a primitive exists.
- Semantics and accessibility: use native semantic elements, programmatic labels, visible focus indicators, keyboard operation for all interactive UI, sufficient contrast, and accessible status/error announcements (`role="status"`, `aria-live`, `aria-describedby` as appropriate). Never rely on color alone.
- Every asynchronous view needs loading, error and empty states where applicable.
- All REST calls go through the centralized API client. Components and hooks must not call `fetch` directly. Do not invent endpoints; implement only against the approved contract in [`docs/api/`](docs/api/README.md).
- Socket.IO integration rules:
  - Consume server-authoritative state; never compute official scores, winners or answer deadlines on the client.
  - Use a single managed socket connection and typed event subscriptions. Register listeners through hooks that clean up on unmount; prevent duplicate subscriptions.
  - Avoid stale React state in callbacks by using reducers, functional updates or refs.
  - Treat events as possibly duplicated or reordered; use server sequence/version fields once defined.
  - On reconnect, resynchronize from the server snapshot rather than patching stale local state.
  - Client countdowns are visual only, derived from server timestamps/deadlines; expiry is confirmed by the server.
- Never render untrusted HTML (`dangerouslySetInnerHTML` requires explicit security review). Never log tokens or passwords.

### 7.3 Backend (`apps/api`, owners: Prashik and Roshan)

Backend code does not exist yet; module scaffolding and test tooling are owned by Prashik and Roshan and must be agreed before implementation. The following standards apply from the first backend PR:

- TypeScript strict mode, modular structure aligned with ownership boundaries, centralized config and error handling.
- Authenticate and authorize every protected request and socket event server-side; admin capabilities are never enforced only in the UI.
- Validate and normalize all input at the boundary. Use the approved error envelope and status codes.
- Never return password hashes, secrets or correct question answers to players before resolution.
- Roshan's match engine is authoritative for question timing, answer validation, scoring, winner determination, result persistence and reconnect snapshots.
- Match completion and progression updates are idempotent per match; Prashik's modules apply XP, badges and leaderboard updates exactly once through the agreed integration contract.
- Backend changes need automated tests at the appropriate level (unit, API integration, socket integration) and must pass backend CI gates once added.

### 7.4 Contracts

- `docs/api/` is the written source of truth; `packages/contracts` (planned) holds shared TypeScript types/schemas derived from approved contracts.
- Contract changes are proposed by the owning backend engineer (REST: Prashik; Socket.IO: Roshan; completion handoff: Roshan and Prashik jointly), reviewed by Shravan for frontend impact, and approved before implementation depends on them.
- Breaking changes require a version bump, migration notes and updates to all affected docs, types, services and tests in coordinated PRs.
- Never silently change event names, payload fields, status codes or error shapes.

### 7.5 Testing

- Frontend unit/component tests use Vitest + React Testing Library; tests must verify user-visible behavior and accessibility roles, not implementation details.
- Mock network/socket boundaries in component tests; do not mock the logic under test.
- Every bug fix includes a regression test where practical.
- Real-time and integration flows are verified with two independent authenticated users; a successful build alone is not acceptance evidence.
- Run `npm run check` before opening a PR. CI repeats format, lint, type-check, tests and build.
- Automated checks complement manual responsive, keyboard and accessibility verification for UI work.

## 8. Definition of Done

A task is DONE only when:

- [ ] All acceptance criteria in the linked issue are met and evidenced.
- [ ] Required tests exist and pass; manual verification evidence is attached where required.
- [ ] `format:check`, `lint`, `typecheck`, `test` and `build` pass locally and in CI.
- [ ] Contracts and documentation are updated for any interface or behavior change.
- [ ] Ownership boundaries were respected or cross-owner agreement is linked.
- [ ] The PR received approval from a team member other than the author.
- [ ] No unresolved review threads or known critical defects remain.
- [ ] The issue is moved to DONE and closed via the merged PR.

## 9. Documentation standards

- Write in clear, concise Markdown. Use relative links between repository docs.
- Label unapproved designs as **Draft/Proposed** and record who must sign off.
- Keep architecture decisions in `docs/architecture/adr/`, contracts in `docs/api/`, and planning/status in `docs/project-management/`.
- Update the README, traceability matrix and backlog when scope or status changes.
