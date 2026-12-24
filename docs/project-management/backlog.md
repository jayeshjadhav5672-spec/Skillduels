# SkillDuels Backlog

Status snapshot: **2026-12-24** (Phase 0 foundation complete via PR #9; Phase 1 work handed off and unblocked).

GitHub issues are the source of truth for active work. This document is the delivery register: it maps task IDs to GitHub issues, records owners, dependencies, priorities and status, and captures the frontend backlog that will be opened as GitHub issues when each milestone becomes ready.

Board workflow: `BACKLOG -> READY -> IN PROGRESS -> IN REVIEW -> BLOCKED / DONE` (definitions in [CONTRIBUTING.md](../../CONTRIBUTING.md#6-github-workflow-and-board)).

## 1. Active tasks (Phase 0 complete, Phase 1 in progress)

| ID     | Issue                                                                | Task                                                                               | Owner                            | Priority | Milestone | Status                                                                                                        | Depends on                          |
| ------ | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------- | -------- | --------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| SD-001 | [#1](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/1)   | Phase 0 repository foundation, architecture, contracts and CI                      | Shravan                          | Critical | M0        | DONE (PR #9 merged)                                                                                           | -                                   |
| SD-002 | [#2](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/2)   | REST API contract v0.1 (auth, profiles, content, admin, progression, leaderboards) | Prashik                          | Critical | M0        | READY                                                                                                         | SD-001 (done)                       |
| SD-003 | [#3](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/3)   | Socket.IO gameplay contract v0.1                                                   | Roshan                           | Critical | M0        | READY                                                                                                         | SD-001 (done)                       |
| SD-004 | [#4](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/4)   | Match-completion, XP/progression and leaderboard integration contract              | Roshan (lead) + Prashik          | Critical | M0        | BLOCKED (#2, #3)                                                                                              | SD-002, SD-003                      |
| SD-005 | [#10](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/10) | Backend scaffold, shared infrastructure and backend CI                             | Prashik (lead) + Roshan (review) | Critical | M1        | READY                                                                                                         | SD-001 (done), align with #2        |
| SD-006 | [#11](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/11) | Authentication and user session APIs (M1 vertical slice)                           | Prashik                          | Critical | M1        | BLOCKED (#2, #10)                                                                                             | SD-002, SD-005                      |
| SD-007 | [#12](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/12) | Socket.IO gateway, authenticated connection and matchmaking queue                  | Roshan                           | Critical | M3        | BLOCKED (#3, #10)                                                                                             | SD-003, SD-005, SD-002 (JWT format) |
| SD-101 | [#5](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/5)   | Design system and reusable UI primitives (UI-ARCH-001)                             | Shravan                          | High     | M1        | IN REVIEW (UI-ARCH-001)                                                                                       | SD-001 (done)                       |
| SD-102 | [#6](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/6)   | Application routing, layouts and access guards                                     | Shravan                          | High     | M1        | IN REVIEW (FE-002 implemented on branch stacked on UI-ARCH-001/PR #13; pending #13 merge + non-author review) | SD-001 (done), SD-101               |
| SD-103 | [#7](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/7)   | API client, auth session and REST service layer                                    | Shravan                          | High     | M1        | BLOCKED (#2)                                                                                                  | SD-002, SD-101, SD-102              |
| SD-104 | [#8](https://github.com/jayeshjadhav5672-spec/Skillduels/issues/8)   | Authentication screens - registration, login and onboarding                        | Shravan                          | High     | M1        | BLOCKED (#2, #7)                                                                                              | SD-002, SD-101, SD-102, SD-103      |

PR #9 was merged on 2026-12-24 under Shravan's team-lead review responsibility after a documented self-review and a temporary, immediately restored branch-protection exception (see [github-workflow-setup.md](github-workflow-setup.md)). **UI-ARCH-001** implements SD-101 (#5: design tokens, 17 reusable primitives including all 15 required components plus IconButton and Alert, docs and tests) and the shell/routing portion of SD-102 (#6: app shell, responsive navigation, lazy placeholder routes, living `/design` gallery, presentational gameplay components and `/play` static preview). **FE-002** completes the remaining SD-102 routing/access-guard scope on a branch stacked on PR #13: Public/Authenticated/Admin layouts, auth/admin guards, safe return paths, route-level states, injectable session interface + test provider, login/admin placeholders and tests; it waits for PR #13 merge before being retargeted/reviewed against `main`. #2, #3, #10, #5 and #6 are ready/in review; #4, #7, #8, #11 and #12 remain blocked until their contract/scaffold dependencies close. Backend follow-up implementation issues (match engine, timers, scoring, results, profiles, content, progression, leaderboards) are broken down by Prashik and Roshan within their ownership.

## 2. Backend handoff and contract dependencies (owners: Prashik and Roshan)

Backend implementation tasks are owned and prioritized by Prashik and Roshan. The following handoff tasks are now live on GitHub:

| Task                                                              | Issue | Owner                           | Milestone | Status  | Depends on                                  |
| ----------------------------------------------------------------- | ----- | ------------------------------- | --------- | ------- | ------------------------------------------- |
| Backend scaffold, shared infrastructure and CI                    | #10   | Prashik (lead), Roshan (review) | M1        | READY   | #9 merged; align health/error with #2       |
| Authentication and user session APIs                              | #11   | Prashik                         | M1        | BLOCKED | #2 approved, #10 merged                     |
| Socket.IO gateway, authenticated connection and matchmaking queue | #12   | Roshan                          | M3        | BLOCKED | #3 approved, #10 merged; JWT format from #2 |

Contract deliverables remain prerequisites for frontend and cross-module work:

| Contract                                   | Blocking impact                                                                                     | Acceptance evidence                                                                                               |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| REST API v0.1 (SD-002 / #2)                | Blocks API client/auth session (SD-103), auth screens (SD-104) and all REST-backed product screens. | Approved `docs/api/rest-contracts.md`, sign-offs, shared types plan, no invented endpoints.                       |
| Socket.IO v0.1 (SD-003 / #3)               | Blocks realtime client layer, matchmaking/live duel/result UI.                                      | Approved `docs/api/socket-contracts.md` with events, acks, snapshots, reconnect rules and security invariants.    |
| Match-completion integration (SD-004 / #4) | Blocks XP/badge/leaderboard update behavior and result-to-progression verification.                 | Approved `docs/api/match-completion-integration.md` with payload, mechanism, idempotency, retry and refresh path. |

Required backend capabilities for milestones M1-M3 are listed in [integration-milestones.md](integration-milestones.md) and traced in [requirements-traceability.md](requirements-traceability.md).

## 3. Future frontend backlog (not yet opened as GitHub issues)

These tasks are refined enough for planning. Each must be opened as a GitHub issue using the feature/task template, assigned and moved to READY before implementation starts. Acceptance criteria below are the minimum; the issue may add detail but must not weaken testing requirements.

### SD-105 - Dashboard and player profile UI

- **Owner:** Shravan | **Priority:** High | **Milestone:** M2
- **Dependencies:** #2, SD-101, SD-102, SD-103
- **Scope:** Authenticated dashboard (player summary, XP/rank progress, quick-play entry points, recent matches) and own/public player profile (safe profile fields, editable allowed fields, match history pagination, achievements summary). No client-side XP/rank calculation.
- **Acceptance criteria:** All data read/written through the typed service layer; loading, error, empty and not-found states; profile update maps server validation errors; match history paginated; keyboard accessible and responsive on desktop/laptop/tablet with mobile-friendly layout.
- **Testing requirements:** RTL + MSW tests for loading/error/empty/success, profile edit success/validation failure, history pagination; routing/navigation test; backend integration smoke once Prashik's APIs are implemented.

### SD-106 - Categories and matchmaking lobby UI

- **Owner:** Shravan | **Priority:** High | **Milestone:** M2/M3
- **Dependencies:** #2, #3, SD-101, SD-102, SD-103, SD-110
- **Scope:** Category selection from the REST contract (#2); matchmaking queue join/cancel and waiting state through the approved Socket.IO contract (#3); navigation to live match on match-found; cancellation, timeout and error states.
- **Acceptance criteria:** Queue state is driven only by server events/snapshot; cancel and duplicate-click prevention behave per contract; reconnect during queue is handled; all states have visible text and accessible announcements; responsive category cards/grid.
- **Testing requirements:** RTL tests with mocked REST + socket events for join, waiting, cancel, match found, timeout, server error and reconnect; real two-user matchmaking integration test in Phase 4.

### SD-107 - Global and weekly leaderboard UI

- **Owner:** Shravan | **Priority:** High | **Milestone:** M2
- **Dependencies:** #2, SD-101, SD-102, SD-103
- **Scope:** Global and weekly leaderboard views with server pagination, period metadata, ranking metric, current-player rank highlighting and navigation between views.
- **Acceptance criteria:** Uses server pagination and ranking data only (no client recomputation); handles loading/error/empty states; accessible table/card semantics and mobile-friendly responsive behavior; period/timezone shown from server metadata.
- **Testing requirements:** RTL + MSW tests for initial load, page navigation, current-player highlight, empty, error and retry; accessibility role/label review.

### SD-108 - Achievements, badges and match history UI

- **Owner:** Shravan | **Priority:** Medium | **Milestone:** M2/M3
- **Dependencies:** #2, #4, SD-101, SD-102, SD-103
- **Scope:** Achievements/badges view (earned/unearned, earned date, display metadata), XP summary integration and paginated match history with result/category/opponent details.
- **Acceptance criteria:** Badge state and XP values come from Prashik's APIs/approved contract; history source agreed with Roshan/Prashik; loading/error/empty states; accessible lists and date formatting; responsive layout.
- **Testing requirements:** RTL + MSW tests for earned/unearned filters, pagination, empty and error states; integration test against real endpoints once available.

### SD-109 - Admin dashboard and content management UI

- **Owner:** Shravan | **Priority:** High | **Milestone:** M2
- **Dependencies:** #2 (admin capabilities), SD-101, SD-102, SD-103
- **Scope:** Admin dashboard shell, question list/filter/pagination, question create/edit/moderation-state actions, category management, confirmation dialogs for destructive/archive actions, admin-only routing backed by server authorization.
- **Acceptance criteria:** 401/403 handled explicitly; admin role enforced server-side and only reflected in UI; correct answers/privileged fields never exposed outside admin-only screens; form validation maps server errors; accessible dialogs with focus trap/Escape; responsive tablet and desktop layouts.
- **Testing requirements:** RTL + MSW tests for role access, list filtering/pagination, create/edit validation, moderation transitions, destructive confirmations and error states; API integration test against Prashik's admin endpoints; verify non-admin requests are rejected by the backend.

### SD-110 - Real-time Socket.IO client layer and match state machine

- **Owner:** Shravan | **Priority:** Critical | **Milestone:** M3
- **Dependencies:** #3, SD-101, SD-102, SD-103
- **Scope:** Single managed socket service/provider, typed event subscriptions, JWT handshake lifecycle, reconnect/resync, authoritative snapshot handling, match reducer/state machine, idempotent handling of duplicate/out-of-order events, display-only timer hook, cleanup on unmount/logout.
- **Acceptance criteria:** No component instantiates sockets; listeners are added/removed without duplicates; reconnect replaces state from snapshot; no stale state in callbacks; client never computes official scores/winner/deadlines; auth errors and ack timeouts produce recoverable states defined by the contract.
- **Testing requirements:** Unit/integration tests with a mock Socket.IO server for connect/auth, event subscription cleanup, duplicate/out-of-order events, ack timeout, reconnect snapshot replacement, logout cleanup and timer derivation; real two-user integration in Phase 4.

### SD-111 - Live duel interface

- **Owner:** Shravan | **Priority:** Critical | **Milestone:** M3
- **Dependencies:** #3, SD-110, SD-101, SD-102
- **Scope:** Complete live match UI: both player identities, official scores, current question, question number/total, countdown display, answer options, submission feedback, opponent progress where the contract exposes it, connection status, match status and all required UI states.
- **Acceptance criteria:** Renders loading/waiting/starting/question active/submitting/accepted/rejected/expired/opponent disconnected/reconnecting/completed/server error states; answer options are keyboard operable and clearly indicate selected/submitted/disabled states; live regions announce key changes without timer spam; timer is display-only anchored to server deadlines; isolated timer updates avoid full-screen re-renders; responsive desktop/tablet/mobile-friendly.
- **Testing requirements:** Component tests for every state and keyboard answer flow; mock-server tests for score/opponent/expiry updates; manual keyboard and contrast review; two-user E2E in Phase 4.

### SD-112 - Match result and progression refresh UI

- **Owner:** Shravan | **Priority:** Critical | **Milestone:** M3
- **Dependencies:** #3, #4, SD-110, SD-101, SD-102
- **Scope:** Official result presentation (win/loss/draw, final scores, question breakdown if provided), actions to continue (for example back to dashboard/categories), progression refresh status and updated XP/rank/leaderboard/achievements via the approved interface from #4.
- **Acceptance criteria:** Result is rendered only from the official server completion event/snapshot; no client score/winner/XP calculation; duplicate completion events are idempotent; eventual consistency shows an explicit updating state and retry on refresh failure; accessible heading and result announcement; both players see consistent official outcome.
- **Testing requirements:** RTL tests for win/loss/draw, duplicate completion, progression refresh pending/success/failure; integration test with Roshan's completion and Prashik's progression; E2E verifies profile XP and leaderboard reflect the match once.

### SD-113 - API integration, error-state and reconnection test suite

- **Owner:** Shravan (coordinator) with Prashik and Roshan | **Priority:** High | **Milestone:** M4
- **Dependencies:** M3, backend implementations of #2/#3/#4
- **Scope:** Automated/scripted integration verification using realistic flows: registration/login, authenticated access, category loading, profile, match joining, question rendering, answer submission, live score sync, reconnect/resync, match completion, XP and leaderboard updates, API error cases and duplicate/idempotency cases.
- **Acceptance criteria:** Tests run against real backend (ephemeral/test database); deterministic fixtures; evidence recorded in CI or release report; failures are actionable and not skipped.
- **Testing requirements:** Integration/contract tests plus two-user Socket.IO flows; negative tests for unauthorized/admin access, late/duplicate answers, duplicate completion and disconnect beyond grace window.

### SD-114 - Component, routing, accessibility and responsive quality pass

- **Owner:** Shravan | **Priority:** High | **Milestone:** M4
- **Dependencies:** M1-M3 UI tasks
- **Scope:** Expand component/routing tests (auth forms, guards, dashboard loading, API errors, leaderboard rendering, match UI states); automated accessibility checks plus manual keyboard/contrast review; responsive verification at desktop, laptop, tablet and mobile-friendly widths.
- **Acceptance criteria:** Quality gaps found are fixed or tracked with issues; evidence attached (test results, screenshots at breakpoints, keyboard walkthrough notes); no critical accessibility blockers.
- **Testing requirements:** Vitest/RTL coverage of required flows, automated a11y checks where practical, manual checklist across supported viewports and keyboard-only operation.

### SD-115 - End-to-end tests with two independent authenticated users

- **Owner:** Shravan with backend owners | **Priority:** Critical | **Milestone:** M4
- **Dependencies:** SD-113, M3 complete
- **Scope:** Playwright (proposed) E2E suite covering public landing, registration, login, category selection, matchmaking with two isolated browser contexts, full duel, live score updates, timer expiry, disconnect/reconnect resync, official result, XP/leaderboard refresh and admin content flow.
- **Acceptance criteria:** Tests use two independent authenticated users; no mocked game logic; isolated test data/seeding; runnable locally and in CI or a documented environment with results recorded; critical flows pass reliably without sleeps as synchronization.
- **Testing requirements:** E2E suite plus seeded test accounts/categories/questions (no production secrets); repeat run/flake check.

### SD-116 - Security review and hardening verification

- **Owner:** Shravan (coordination) + Prashik + Roshan | **Priority:** Critical | **Milestone:** M4
- **Dependencies:** M2/M3 backend and frontend features
- **Scope:** Review authentication/token handling, admin authorization, input validation, XSS/rendering safety, socket auth and event validation, answer-leakage prevention, CORS/headers/rate limiting (backend owners), secrets configuration, dependency audit and error message leakage.
- **Acceptance criteria:** Findings triaged and fixed or explicitly accepted with rationale; admin endpoints and socket events verified server-side with non-admin tokens; no secrets in repo or client bundle; dependency audit reviewed.
- **Testing requirements:** Manual review checklist, authorization negative tests, secret scan of repo/build output, dependency audit evidence.

### SD-117 - Release preparation, deployment and production verification

- **Owner:** Shravan with Prashik and Roshan | **Priority:** Critical | **Milestone:** M5
- **Dependencies:** M4 complete
- **Scope:** Environment configuration for each deployment target, production frontend build and deployment (with SPA fallback), backend integration verification, health-check verification, seed/demo data, final README/docs, release notes and demo preparation.
- **Acceptance criteria:** Every item in [release-checklist.md](release-checklist.md) is checked with evidence; production frontend reaches the production backend and Socket.IO over HTTPS/WSS; health check verified; no secrets exposed; rollback path documented; demo script and accounts prepared without committing credentials.
- **Testing requirements:** Production smoke test from a clean browser session including registration/login and two-user match flow; health check; log review; post-deploy verification evidence.

## 4. Blockers and decisions log

| Item                                    | Owner                                                                  | Status                                                                                                                                          | Needed to unblock                                                                                                                                                                  |
| --------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foundation PR approval (#1)             | Shravan (review responsibility) + Prashik/Roshan (requested reviewers) | DONE - PR #9 merged; self-review recorded, approval requirement temporarily lifted and restored; backend reviewers did not approve before merge | No action; independent review continues on contracts #2-#4 and backend PRs.                                                                                                        |
| REST API contract v0.1 (#2)             | Prashik                                                                | READY - unblocked after #9 merge                                                                                                                | Prashik authors contract in `docs/api/rest-contracts.md`; Shravan reviews capability coverage; merged with sign-off.                                                               |
| Socket.IO contract v0.1 (#3)            | Roshan                                                                 | READY - unblocked after #9 merge                                                                                                                | Roshan authors contract in `docs/api/socket-contracts.md`; Shravan reviews live-match states; merged with sign-off.                                                                |
| Completion/progression integration (#4) | Roshan + Prashik                                                       | BLOCKED (#2, #3)                                                                                                                                | Joint design decision and sign-off; frontend refresh path confirmed.                                                                                                               |
| Backend scaffold (#10)                  | Prashik (lead) + Roshan (review)                                       | READY - unblocked after #9 merge                                                                                                                | Prashik creates `apps/api` scaffold per issue; Roshan reviews shared infrastructure/Socket.IO attach point; Shravan coordinates CI workflow update.                                |
| GitHub delivery board (Projects v2)     | Shravan                                                                | Not created                                                                                                                                     | Active `gh` token lacks `project` scope. Run `gh auth refresh -s project` and follow [github-workflow-setup.md](github-workflow-setup.md). Labels, milestones and issues are live. |

## 5. Backlog rules

- Every task has one accountable owner, scope, dependencies, acceptance criteria and testing requirements before it is READY.
- Must-priority requirements in [requirements-traceability.md](requirements-traceability.md) are completed before optional gamification enhancements.
- Backend owners break down their implementation work into issues within their ownership; this register tracks coordination and frontend tasks.
- When a future task is opened as an issue, add its issue number beside the task ID here and keep the status current.
